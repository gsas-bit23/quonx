// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Ownable2Step} from "./utils/Ownable2Step.sol";

/// @title RiskPolicy
/// @notice On-chain transaction risk classification policy for QuantumShield smart accounts.
/// @dev Determines whether a transaction may take the ECDSA-only low-risk fast path or requires
///      an ML-DSA-65 post-quantum guardian co-signature.
contract RiskPolicy is Ownable2Step {
    /// @notice Default maximum native value allowed on the ECDSA-only fast path (0.1 OKB / ETH).
    uint256 public maxSafeValue = 0.1 ether;

    /// @notice Default maximum ERC-20 approval allowance allowed without guardian co-signature (0 = any non-zero approval is risky).
    uint256 public maxSafeApproval = 0;

    /// @notice Allowlist of trusted contract targets for non-dangerous function calls.
    mapping(address => bool) public trustedTargets;

    // Dangerous 4-byte function selectors
    bytes4 internal constant APPROVE_SELECTOR = bytes4(keccak256("approve(address,uint256)"));
    bytes4 internal constant INCREASE_ALLOWANCE_SELECTOR = bytes4(keccak256("increaseAllowance(address,uint256)"));
    bytes4 internal constant SET_APPROVAL_FOR_ALL_SELECTOR = bytes4(keccak256("setApprovalForAll(address,bool)"));
    bytes4 internal constant PERMIT_EIP2612_SELECTOR =
        bytes4(keccak256("permit(address,address,uint256,uint256,uint8,bytes32,bytes32)"));
    bytes4 internal constant PERMIT_DAI_SELECTOR =
        bytes4(keccak256("permit(address,address,uint256,uint256,bool,uint8,bytes32,bytes32)"));
    bytes4 internal constant PERMIT2_SINGLE_SELECTOR =
        bytes4(keccak256("permit(address,((address,uint160,uint48,uint48),address,uint256),bytes)"));
    bytes4 internal constant PERMIT2_BATCH_SELECTOR =
        bytes4(keccak256("permit(address,((address,uint160,uint48,uint48)[],address,uint256),bytes)"));
    bytes4 internal constant TRANSFER_FROM_SELECTOR = bytes4(keccak256("transferFrom(address,address,uint256)"));
    bytes4 internal constant SAFE_TRANSFER_FROM_3_SELECTOR =
        bytes4(keccak256("safeTransferFrom(address,address,uint256)"));
    bytes4 internal constant SAFE_TRANSFER_FROM_4_SELECTOR =
        bytes4(keccak256("safeTransferFrom(address,address,uint256,bytes)"));
    bytes4 internal constant UPGRADE_TO_SELECTOR = bytes4(keccak256("upgradeTo(address)"));
    bytes4 internal constant UPGRADE_TO_AND_CALL_SELECTOR = bytes4(keccak256("upgradeToAndCall(address,bytes)"));
    bytes4 internal constant TRANSFER_OWNERSHIP_SELECTOR = bytes4(keccak256("transferOwnership(address)"));

    event MaxSafeValueUpdated(uint256 oldValue, uint256 newValue);
    event MaxSafeApprovalUpdated(uint256 oldValue, uint256 newValue);
    event TrustedTargetUpdated(address indexed target, bool trusted);

    error ZeroAddressTarget();

    constructor(address initialOwner) Ownable2Step(initialOwner) {}

    /// @notice Updates the maximum native value threshold for ECDSA-only transfers.
    function setMaxSafeValue(uint256 newMaxSafeValue) external onlyOwner {
        uint256 oldValue = maxSafeValue;
        maxSafeValue = newMaxSafeValue;
        emit MaxSafeValueUpdated(oldValue, newMaxSafeValue);
    }

    /// @notice Updates the maximum ERC-20 approval threshold for ECDSA-only approvals.
    function setMaxSafeApproval(uint256 newMaxSafeApproval) external onlyOwner {
        uint256 oldValue = maxSafeApproval;
        maxSafeApproval = newMaxSafeApproval;
        emit MaxSafeApprovalUpdated(oldValue, newMaxSafeApproval);
    }

    /// @notice Sets whether a contract target is on the trusted allowlist.
    function setTrustedTarget(address target, bool trusted) external onlyOwner {
        if (target == address(0)) {
            revert ZeroAddressTarget();
        }
        trustedTargets[target] = trusted;
        emit TrustedTargetUpdated(target, trusted);
    }

    /// @notice Batch-updates trusted target statuses.
    function batchSetTrustedTargets(address[] calldata targets, bool trusted) external onlyOwner {
        uint256 len = targets.length;
        for (uint256 i = 0; i < len; ++i) {
            address target = targets[i];
            if (target == address(0)) {
                revert ZeroAddressTarget();
            }
            trustedTargets[target] = trusted;
            emit TrustedTargetUpdated(target, trusted);
        }
    }

    /// @notice Classifies whether a proposed call from `account` is risky and requires PQ guardian co-signing.
    /// @param account The smart account initiating the call.
    /// @param target The destination address.
    /// @param value Native OKB/ETH value attached to the call.
    /// @param data Calldata payload.
    /// @return risky True if ML-DSA-65 guardian co-signature is required.
    /// @return reason Human-readable classification code.
    function isRisky(address account, address target, uint256 value, bytes calldata data)
        external
        view
        returns (bool risky, string memory reason)
    {
        // Self-calls are unconditionally risky to prevent ECDSA-only privilege escalation.
        if (target == account) {
            return (true, "SELF_CALL_PRIVILEGED");
        }

        // Calls to address(0) (e.g., contract creation or accidental burn) are always risky.
        if (target == address(0)) {
            return (true, "ZERO_ADDRESS_TARGET");
        }

        // High native value transfers require PQ guardian authorization.
        if (value > maxSafeValue) {
            return (true, "VALUE_EXCEEDS_THRESHOLD");
        }

        // Plain native transfer within maxSafeValue takes the low-risk ECDSA fast path.
        if (data.length == 0) {
            return (false, "LOW_RISK_NATIVE_TRANSFER");
        }

        // Non-empty calldata shorter than 4 bytes is malformed/ambiguous -> fail closed.
        if (data.length < 4) {
            return (true, "MALFORMED_CALLDATA");
        }

        bytes4 selector = bytes4(data[:4]);

        if (selector == APPROVE_SELECTOR) {
            if (data.length < 68) {
                return (true, "MALFORMED_APPROVE");
            }
            (, uint256 amount) = abi.decode(data[4:], (address, uint256));
            if (amount == type(uint256).max) {
                return (true, "UNLIMITED_APPROVAL");
            }
            if (amount > maxSafeApproval) {
                return (true, "APPROVAL_EXCEEDS_THRESHOLD");
            }
        } else if (selector == INCREASE_ALLOWANCE_SELECTOR) {
            if (data.length < 68) {
                return (true, "MALFORMED_INCREASE_ALLOWANCE");
            }
            (, uint256 addedValue) = abi.decode(data[4:], (address, uint256));
            if (addedValue == type(uint256).max || addedValue > maxSafeApproval || addedValue > 0) {
                return (true, "INCREASE_ALLOWANCE_RISKY");
            }
        } else if (selector == SET_APPROVAL_FOR_ALL_SELECTOR) {
            if (data.length < 68) {
                return (true, "MALFORMED_SET_APPROVAL_FOR_ALL");
            }
            (, bool approved) = abi.decode(data[4:], (address, bool));
            if (approved) {
                return (true, "SET_APPROVAL_FOR_ALL_TRUE");
            }
        } else if (
            selector == PERMIT_EIP2612_SELECTOR || selector == PERMIT_DAI_SELECTOR
                || selector == PERMIT2_SINGLE_SELECTOR || selector == PERMIT2_BATCH_SELECTOR
        ) {
            return (true, "PERMIT_CALL");
        } else if (
            selector == TRANSFER_FROM_SELECTOR || selector == SAFE_TRANSFER_FROM_3_SELECTOR
                || selector == SAFE_TRANSFER_FROM_4_SELECTOR
        ) {
            return (true, "TRANSFER_FROM_CALL");
        } else if (selector == UPGRADE_TO_SELECTOR || selector == UPGRADE_TO_AND_CALL_SELECTOR) {
            return (true, "CONTRACT_UPGRADE_CALL");
        } else if (selector == TRANSFER_OWNERSHIP_SELECTOR) {
            return (true, "OWNERSHIP_TRANSFER_CALL");
        }

        // Any interaction with an unknown / non-allowlisted contract is risky.
        if (!trustedTargets[target]) {
            return (true, "UNTRUSTED_TARGET_CONTRACT");
        }

        return (false, "TRUSTED_CONTRACT_CALL");
    }
}
