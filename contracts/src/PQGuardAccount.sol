// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {IAccount, PackedUserOperation} from "./interfaces/IEntryPointV07.sol";
import {ECDSA} from "./libraries/ECDSA.sol";
import {MLDSA65Verifier} from "./libraries/MLDSA65Verifier.sol";
import {RiskPolicy} from "./RiskPolicy.sol";
import {ReentrancyGuard} from "./utils/ReentrancyGuard.sol";

/// @title PQGuardAccount
/// @notice Hardened ERC-4337 v0.7 smart account with hybrid ECDSA + ML-DSA-65 post-quantum guardian protection.
/// @dev Low-risk transactions (e.g. small native transfers) succeed with owner ECDSA alone.
///      Risky transactions, privileged self-calls, policy modifications, and batches unconditionally
///      require a valid ML-DSA-65 guardian co-signature verified via the native X Layer precompile.
contract PQGuardAccount is IAccount, ReentrancyGuard {
    /// @notice Official ERC-4337 EntryPoint v0.7 on X Layer.
    address public constant DEFAULT_ENTRYPOINT = 0x0000000071727De22E5E9d8BAf0edAc6f37da032;

    /// @notice Timelock delay before an owner-initiated guardian recovery can be finalized.
    uint256 public constant RECOVERY_DELAY = 48 hours;

    uint256 internal constant SIG_VALIDATION_SUCCESS = 0;
    uint256 internal constant SIG_VALIDATION_FAILED = 1;

    uint256 internal constant ECDSA_SIG_LEN = 65;
    uint256 internal constant GUARDIAN_BUNDLE_LEN =
        ECDSA_SIG_LEN + MLDSA65Verifier.PK_LEN + MLDSA65Verifier.SIG_LEN; // 5326 bytes

    bytes32 public constant GUARDIAN_USEROP_TYPEHASH =
        keccak256("QuantumShieldGuardianUserOp(uint256 chainId,address account,bytes32 userOpHash)");
    bytes32 public constant DIRECT_EXEC_TYPEHASH = keccak256(
        "QuantumShieldDirectExec(uint256 chainId,address account,address target,uint256 value,bytes32 dataHash,uint256 nonce,uint256 deadline)"
    );
    bytes32 public constant GUARDIAN_DIRECT_TYPEHASH =
        keccak256("QuantumShieldGuardianDirect(uint256 chainId,address account,bytes32 directDigest)");

    /// @notice Immutable ERC-4337 EntryPoint v0.7 address.
    address public immutable entryPoint;

    /// @notice Primary ECDSA owner address.
    address public owner;

    /// @notice Keccak-256 hash of the active 1952-byte ML-DSA-65 guardian public key.
    bytes32 public guardianPkHash;

    /// @notice On-chain risk classification policy contract.
    RiskPolicy public policy;

    /// @notice Strict sequential nonce for `executeDirect` replay protection.
    uint256 public directNonce;

    /// @notice Pending replacement guardian key hash during a 48h timelocked recovery.
    bytes32 public pendingGuardianPkHash;

    /// @notice Timestamp when the pending guardian recovery unlocks.
    uint256 public recoveryUnlockTime;

    event Executed(address indexed target, uint256 value, bytes data);
    event ExecutedDirect(address indexed target, uint256 value, uint256 indexed nonce, bool guardianVerified);
    event GuardianRotated(bytes32 indexed oldPkHash, bytes32 indexed newPkHash);
    event PolicyUpdated(address indexed oldPolicy, address indexed newPolicy);
    event GuardianRecoveryInitiated(bytes32 indexed newPkHash, uint256 unlockTime);
    event GuardianRecoveryCancelled(bytes32 indexed cancelledPkHash);
    event GuardianRecoveryFinalized(bytes32 indexed newPkHash);

    error OnlyEntryPoint();
    error OnlyOwner();
    error OnlySelf();
    error ZeroAddress();
    error ZeroGuardianPkHash();
    error ArrayLengthMismatch();
    error DeadlineExpired(uint256 deadline, uint256 currentTimestamp);
    error InvalidNonce(uint256 provided, uint256 expected);
    error InvalidOwnerSignature();
    error InvalidGuardianPublicKey();
    error InvalidGuardianSignature();
    error NoPendingRecovery();
    error RecoveryTimelockActive(uint256 unlockTime, uint256 currentTimestamp);

    modifier onlyEntryPoint() {
        if (msg.sender != entryPoint) {
            revert OnlyEntryPoint();
        }
        _;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) {
            revert OnlyOwner();
        }
        _;
    }

    modifier onlySelf() {
        if (msg.sender != address(this)) {
            revert OnlySelf();
        }
        _;
    }

    constructor(address _entryPoint, address _owner, bytes32 _guardianPkHash, address _policy) {
        address ep = _entryPoint == address(0) ? DEFAULT_ENTRYPOINT : _entryPoint;
        if (_owner == address(0) || _policy == address(0)) {
            revert ZeroAddress();
        }
        if (_guardianPkHash == bytes32(0)) {
            revert ZeroGuardianPkHash();
        }

        entryPoint = ep;
        owner = _owner;
        guardianPkHash = _guardianPkHash;
        policy = RiskPolicy(_policy);
    }

    receive() external payable {}

    /// @notice Computes the domain-separated ML-DSA-65 guardian digest for an ERC-4337 UserOperation.
    function getGuardianUserOpDigest(bytes32 userOpHash) public view returns (bytes32) {
        return keccak256(abi.encode(GUARDIAN_USEROP_TYPEHASH, block.chainid, address(this), userOpHash));
    }

    /// @notice Computes the domain-separated digest signed by the owner ECDSA key for `executeDirect`.
    function getDirectExecDigest(
        address target,
        uint256 value,
        bytes calldata data,
        uint256 nonce,
        uint256 deadline
    ) public view returns (bytes32) {
        return keccak256(
            abi.encode(DIRECT_EXEC_TYPEHASH, block.chainid, address(this), target, value, keccak256(data), nonce, deadline)
        );
    }

    /// @notice Computes the domain-separated ML-DSA-65 guardian digest for `executeDirect`.
    function getGuardianDirectDigest(bytes32 directDigest) public view returns (bytes32) {
        return keccak256(abi.encode(GUARDIAN_DIRECT_TYPEHASH, block.chainid, address(this), directDigest));
    }

    /// @notice Packs an ECDSA signature with an ML-DSA-65 guardian public key and signature for `userOp.signature`.
    function encodeGuardianUserOpSignature(
        bytes calldata ecdsaSig,
        bytes calldata guardianPk,
        bytes calldata guardianSig
    ) external pure returns (bytes memory) {
        return abi.encodePacked(ecdsaSig, guardianPk, guardianSig);
    }

    /// @notice External pure helper to safely decode `execute(address,uint256,bytes)` arguments via try/catch.
    function decodeExecuteArgs(bytes calldata args)
        external
        pure
        returns (address target, uint256 value, bytes memory data)
    {
        return abi.decode(args, (address, uint256, bytes));
    }

    /// @inheritdoc IAccount
    function validateUserOp(
        PackedUserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 missingAccountFunds
    ) external onlyEntryPoint returns (uint256 validationData) {
        validationData = _validateSignature(userOp, userOpHash);
        _payPrefund(missingAccountFunds);
    }

    /// @notice Executes a single call from EntryPoint v0.7.
    function execute(address target, uint256 value, bytes calldata data) external onlyEntryPoint nonReentrant {
        _call(target, value, data);
        emit Executed(target, value, data);
    }

    /// @notice Executes a batch of calls from EntryPoint v0.7. Always requires guardian co-signature in `validateUserOp`.
    function executeBatch(
        address[] calldata targets,
        uint256[] calldata values,
        bytes[] calldata datas
    ) external onlyEntryPoint nonReentrant {
        uint256 len = targets.length;
        if (len != values.length || len != datas.length) {
            revert ArrayLengthMismatch();
        }
        for (uint256 i = 0; i < len; ++i) {
            _call(targets[i], values[i], datas[i]);
            emit Executed(targets[i], values[i], datas[i]);
        }
    }

    /// @notice Bundler-independent direct execution path with identical ECDSA + ML-DSA-65 risk enforcement.
    function executeDirect(
        address target,
        uint256 value,
        bytes calldata data,
        uint256 nonce,
        uint256 deadline,
        bytes calldata ecdsaSig,
        bytes calldata guardianPk,
        bytes calldata guardianSig
    ) external nonReentrant {
        if (block.timestamp > deadline) {
            revert DeadlineExpired(deadline, block.timestamp);
        }
        if (nonce != directNonce) {
            revert InvalidNonce(nonce, directNonce);
        }
        // Increment nonce prior to any external call (Checks-Effects-Interactions).
        unchecked {
            directNonce = nonce + 1;
        }

        bytes32 directDigest = getDirectExecDigest(target, value, data, nonce, deadline);
        bool needsGuardian = _requiresGuardianForCall(target, value, data);
        _verifyDirectSignatures(directDigest, needsGuardian, ecdsaSig, guardianPk, guardianSig);

        _call(target, value, data);
        emit ExecutedDirect(target, value, nonce, needsGuardian);
    }

    function _verifyDirectSignatures(
        bytes32 directDigest,
        bool needsGuardian,
        bytes calldata ecdsaSig,
        bytes calldata guardianPk,
        bytes calldata guardianSig
    ) internal view {
        address recovered = ECDSA.tryRecover(ECDSA.toEthSignedMessageHash(directDigest), ecdsaSig);
        if (recovered != owner) {
            revert InvalidOwnerSignature();
        }
        if (needsGuardian) {
            if (keccak256(guardianPk) != guardianPkHash) {
                revert InvalidGuardianPublicKey();
            }
            bytes32 guardianDigest = getGuardianDirectDigest(directDigest);
            if (!MLDSA65Verifier.verify(guardianPk, guardianSig, guardianDigest)) {
                revert InvalidGuardianSignature();
            }
        }
    }

    /// @notice Rotates the ML-DSA-65 guardian public key hash. Callable ONLY via guardian-authorized self-call.
    function rotateGuardian(bytes32 newGuardianPkHash) external onlySelf {
        if (newGuardianPkHash == bytes32(0)) {
            revert ZeroGuardianPkHash();
        }
        bytes32 oldHash = guardianPkHash;
        guardianPkHash = newGuardianPkHash;
        emit GuardianRotated(oldHash, newGuardianPkHash);
    }

    /// @notice Replaces the on-chain RiskPolicy contract. Callable ONLY via guardian-authorized self-call.
    function setPolicy(address newPolicy) external onlySelf {
        if (newPolicy == address(0)) {
            revert ZeroAddress();
        }
        address oldPolicy = address(policy);
        policy = RiskPolicy(newPolicy);
        emit PolicyUpdated(oldPolicy, newPolicy);
    }

    /// @notice Starts a 48-hour timelocked guardian recovery if the user loses their ML-DSA-65 guardian key.
    function initiateGuardianRecovery(bytes32 newPkHash) external onlyOwner {
        if (newPkHash == bytes32(0)) {
            revert ZeroGuardianPkHash();
        }
        uint256 unlockTime = block.timestamp + RECOVERY_DELAY;
        pendingGuardianPkHash = newPkHash;
        recoveryUnlockTime = unlockTime;
        emit GuardianRecoveryInitiated(newPkHash, unlockTime);
    }

    /// @notice Cancels an active guardian recovery. Callable ONLY via guardian-authorized self-call.
    function cancelGuardianRecovery() external onlySelf {
        bytes32 cancelled = pendingGuardianPkHash;
        if (cancelled == bytes32(0)) {
            revert NoPendingRecovery();
        }
        pendingGuardianPkHash = bytes32(0);
        recoveryUnlockTime = 0;
        emit GuardianRecoveryCancelled(cancelled);
    }

    /// @notice Finalizes guardian recovery after the 48-hour timelock expires.
    function finalizeGuardianRecovery() external onlyOwner {
        bytes32 newHash = pendingGuardianPkHash;
        if (newHash == bytes32(0)) {
            revert NoPendingRecovery();
        }
        if (block.timestamp < recoveryUnlockTime) {
            revert RecoveryTimelockActive(recoveryUnlockTime, block.timestamp);
        }

        bytes32 oldHash = guardianPkHash;
        guardianPkHash = newHash;
        pendingGuardianPkHash = bytes32(0);
        recoveryUnlockTime = 0;

        emit GuardianRotated(oldHash, newHash);
        emit GuardianRecoveryFinalized(newHash);
    }

    /// @dev Validates ECDSA owner signature and, if required by callData/policy, ML-DSA-65 guardian signature.
    function _validateSignature(PackedUserOperation calldata userOp, bytes32 userOpHash)
        internal
        view
        returns (uint256)
    {
        bytes calldata sig = userOp.signature;
        bool hasGuardianBundle;
        if (sig.length == ECDSA_SIG_LEN) {
            hasGuardianBundle = false;
        } else if (sig.length == GUARDIAN_BUNDLE_LEN) {
            hasGuardianBundle = true;
        } else {
            return SIG_VALIDATION_FAILED;
        }

        bytes memory ecdsaSig = sig[:ECDSA_SIG_LEN];
        address recovered = ECDSA.tryRecover(ECDSA.toEthSignedMessageHash(userOpHash), ecdsaSig);
        if (recovered != owner) {
            return SIG_VALIDATION_FAILED;
        }

        bool needsGuardian = _requiresGuardianForUserOp(userOp.callData);
        if (!needsGuardian) {
            return SIG_VALIDATION_SUCCESS;
        }

        if (!hasGuardianBundle) {
            return SIG_VALIDATION_FAILED;
        }

        bytes calldata guardianPk = sig[ECDSA_SIG_LEN:ECDSA_SIG_LEN + MLDSA65Verifier.PK_LEN];
        bytes calldata guardianSig = sig[ECDSA_SIG_LEN + MLDSA65Verifier.PK_LEN:GUARDIAN_BUNDLE_LEN];

        if (keccak256(guardianPk) != guardianPkHash) {
            return SIG_VALIDATION_FAILED;
        }

        bytes32 guardianDigest = getGuardianUserOpDigest(userOpHash);
        if (!MLDSA65Verifier.verify(guardianPk, guardianSig, guardianDigest)) {
            return SIG_VALIDATION_FAILED;
        }

        return SIG_VALIDATION_SUCCESS;
    }

    /// @dev Fail-closed selector inspection: ONLY `this.execute.selector` with a non-risky call can skip guardian.
    ///      `executeBatch`, `rotateGuardian`, `setPolicy`, `cancelGuardianRecovery`, and any unknown selector
    ///      ALWAYS require an ML-DSA-65 guardian co-signature.
    function _requiresGuardianForUserOp(bytes calldata callData) internal view returns (bool) {
        if (callData.length < 4) {
            return true;
        }
        bytes4 selector = bytes4(callData[:4]);
        if (selector != this.execute.selector) {
            return true;
        }

        try this.decodeExecuteArgs(callData[4:]) returns (address target, uint256 value, bytes memory data) {
            if (target == address(this) || target == address(policy)) {
                return true;
            }
            (bool risky,) = policy.isRisky(address(this), target, value, data);
            return risky;
        } catch {
            return true;
        }
    }

    function _requiresGuardianForCall(address target, uint256 value, bytes calldata data)
        internal
        view
        returns (bool)
    {
        if (target == address(this) || target == address(policy)) {
            return true;
        }
        (bool risky,) = policy.isRisky(address(this), target, value, data);
        return risky;
    }

    function _call(address target, uint256 value, bytes calldata data) internal {
        (bool success, bytes memory result) = target.call{value: value}(data);
        if (!success) {
            assembly ("memory-safe") {
                revert(add(result, 0x20), mload(result))
            }
        }
    }

    function _payPrefund(uint256 missingAccountFunds) internal {
        if (missingAccountFunds != 0) {
            (bool success,) = payable(msg.sender).call{value: missingAccountFunds, gas: type(uint256).max}("");
            (success); // Ignore failure per ERC-4337 spec (EntryPoint verifies prefund balance).
        }
    }
}
