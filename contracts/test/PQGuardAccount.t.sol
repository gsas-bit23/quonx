// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {PackedUserOperation} from "../src/interfaces/IEntryPointV07.sol";
import {ECDSA} from "../src/libraries/ECDSA.sol";
import {MLDSA65Verifier} from "../src/libraries/MLDSA65Verifier.sol";
import {PQGuardAccount} from "../src/PQGuardAccount.sol";
import {PQGuardFactory} from "../src/PQGuardFactory.sol";
import {RiskPolicy} from "../src/RiskPolicy.sol";
import {Deploy} from "../script/Deploy.s.sol";
import {MockMLDSA65Precompile} from "./mocks/MockMLDSA65Precompile.sol";
import {TestBase} from "./utils/TestBase.sol";

/// @notice Minimal mock ERC-20 / ERC-721 / upgradeable target for testing risk policy & execution.
contract MockTarget {
    mapping(address => uint256) public allowances;
    mapping(address => bool) public operators;
    uint256 public counter;

    function approve(address spender, uint256 amount) external returns (bool) {
        allowances[spender] = amount;
        return true;
    }

    function increaseAllowance(address spender, uint256 addedValue) external returns (bool) {
        allowances[spender] += addedValue;
        return true;
    }

    function setApprovalForAll(address operator, bool approved) external {
        operators[operator] = approved;
    }

    function ping(uint256 x) external payable returns (uint256) {
        counter += x;
        return counter;
    }

    function upgradeTo(address) external {}
    function transferOwnership(address) external {}
    function transferFrom(address, address, uint256) external pure returns (bool) {
        return true;
    }

    function willRevert() external pure {
        revert("TARGET_REVERTED");
    }
}

contract PQGuardAccountTest is TestBase {
    uint256 internal constant OWNER_PK = 0xA11CE;
    uint256 internal constant ATTACKER_PK = 0xBAD01;

    address internal ownerAddr;
    address internal entryPoint;
    address internal recipient;

    bytes internal guardianPk;
    bytes32 internal guardianPkHash;
    bytes internal newGuardianPk;
    bytes32 internal newGuardianPkHash;

    RiskPolicy internal policy;
    PQGuardFactory internal factory;
    PQGuardAccount internal account;
    MockTarget internal trustedContract;
    MockTarget internal unknownContract;

    function setUp() public {
        vm.chainId(196); // X Layer Mainnet
        vm.warp(1_700_000_000);

        // Etch mock ML-DSA-65 precompile strictly in test environment
        MockMLDSA65Precompile mockPrecompile = new MockMLDSA65Precompile();
        vm.etch(MLDSA65Verifier.ML_DSA_PRECOMPILE, address(mockPrecompile).code);

        ownerAddr = vm.addr(OWNER_PK);
        entryPoint = 0x0000000071727De22E5E9d8BAf0edAc6f37da032;
        recipient = address(0xBEEF);

        guardianPk = makeMockPk(keccak256("GUARDIAN_1"));
        guardianPkHash = keccak256(guardianPk);
        newGuardianPk = makeMockPk(keccak256("GUARDIAN_2"));
        newGuardianPkHash = keccak256(newGuardianPk);

        policy = new RiskPolicy(address(this));
        factory = new PQGuardFactory(entryPoint);
        account = factory.createAccount(ownerAddr, guardianPkHash, address(policy), 1);

        trustedContract = new MockTarget();
        unknownContract = new MockTarget();
        policy.setTrustedTarget(address(trustedContract), true);

        vm.deal(address(account), 10 ether);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------

    function _signDirect(
        address target,
        uint256 value,
        bytes memory data,
        uint256 nonce,
        uint256 deadline,
        uint256 signerPk,
        bool includeGuardian
    ) internal view returns (bytes memory ecdsaSig, bytes memory gPk, bytes memory gSig) {
        bytes32 directDigest = account.getDirectExecDigest(target, value, data, nonce, deadline);
        ecdsaSig = signECDSA(signerPk, ECDSA.toEthSignedMessageHash(directDigest));
        if (includeGuardian) {
            gPk = guardianPk;
            bytes32 guardianDigest = account.getGuardianDirectDigest(directDigest);
            gSig = signMockMLDSA65(guardianPk, guardianDigest);
        } else {
            gPk = "";
            gSig = "";
        }
    }

    function _buildUserOp(bytes memory callData, bytes memory sig) internal view returns (PackedUserOperation memory) {
        return PackedUserOperation({
            sender: address(account),
            nonce: 0,
            initCode: "",
            callData: callData,
            accountGasLimits: bytes32(0),
            preVerificationGas: 50_000,
            gasFees: bytes32(0),
            paymasterAndData: "",
            signature: sig
        });
    }

    // -------------------------------------------------------------------------
    // Low-Risk Path (ECDSA only)
    // -------------------------------------------------------------------------

    function test_LowRiskNativeTransfer_ECDSAOnly_Succeeds() public {
        uint256 amount = 0.05 ether;
        uint256 deadline = block.timestamp + 10 minutes;
        (bytes memory ecdsaSig, bytes memory gPk, bytes memory gSig) =
            _signDirect(recipient, amount, "", 0, deadline, OWNER_PK, false);

        uint256 beforeBal = recipient.balance;
        account.executeDirect(recipient, amount, "", 0, deadline, ecdsaSig, gPk, gSig);

        assertEq(recipient.balance, beforeBal + amount, "recipient should receive 0.05 ETH");
        assertEq(account.directNonce(), 1, "directNonce should increment");
    }

    function test_TrustedContractSafeCall_ECDSAOnly_Succeeds() public {
        bytes memory data = abi.encodeCall(MockTarget.ping, (42));
        uint256 deadline = block.timestamp + 10 minutes;
        (bytes memory ecdsaSig, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, false);

        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig, gPk, gSig);
        assertEq(trustedContract.counter(), 42, "trusted ping should succeed");
    }

    function test_RevokeApproveZeroOnTrustedTarget_ECDSAOnly_Succeeds() public {
        bytes memory data = abi.encodeCall(MockTarget.approve, (recipient, 0));
        uint256 deadline = block.timestamp + 10 minutes;
        (bytes memory ecdsaSig, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, false);

        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig, gPk, gSig);
        assertEq(trustedContract.allowances(recipient), 0, "revoke approve(0) should succeed");
    }

    // -------------------------------------------------------------------------
    // Risky Actions Require ML-DSA-65 Guardian
    // -------------------------------------------------------------------------

    function test_HighValueTransfer_RequiresGuardian() public {
        uint256 amount = 0.5 ether; // > 0.1 ether default maxSafeValue
        uint256 deadline = block.timestamp + 10 minutes;

        // Without guardian -> reverts
        (bytes memory ecdsaSig,,) = _signDirect(recipient, amount, "", 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(recipient, amount, "", 0, deadline, ecdsaSig, "", "");

        // With valid guardian -> succeeds
        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(recipient, amount, "", 0, deadline, OWNER_PK, true);
        account.executeDirect(recipient, amount, "", 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(recipient.balance, amount, "high value transfer should succeed with guardian");
    }

    function test_UnlimitedApprove_RequiresGuardian() public {
        bytes memory data = abi.encodeCall(MockTarget.approve, (recipient, type(uint256).max));
        uint256 deadline = block.timestamp + 10 minutes;

        (bytes memory ecdsaSig,,) = _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig, "", "");

        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(trustedContract.allowances(recipient), type(uint256).max, "approve should succeed with guardian");
    }

    function test_IncreaseAllowance_RequiresGuardian() public {
        bytes memory data = abi.encodeCall(MockTarget.increaseAllowance, (recipient, 100));
        uint256 deadline = block.timestamp + 10 minutes;

        (bytes memory ecdsaSig,,) = _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig, "", "");

        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(trustedContract.allowances(recipient), 100, "increaseAllowance should succeed with guardian");
    }

    function test_SetApprovalForAllTrue_RequiresGuardian() public {
        bytes memory data = abi.encodeCall(MockTarget.setApprovalForAll, (recipient, true));
        uint256 deadline = block.timestamp + 10 minutes;

        (bytes memory ecdsaSig,,) = _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig, "", "");

        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(trustedContract), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(trustedContract), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertTrue(trustedContract.operators(recipient), "setApprovalForAll should succeed with guardian");

        // Revoking setApprovalForAll(false) on a trusted contract is low-risk (ECDSA-only succeeds)
        bytes memory revokeData = abi.encodeCall(MockTarget.setApprovalForAll, (recipient, false));
        (bytes memory revokeSig,,) = _signDirect(address(trustedContract), 0, revokeData, 1, deadline, OWNER_PK, false);
        account.executeDirect(address(trustedContract), 0, revokeData, 1, deadline, revokeSig, "", "");
        assertFalse(trustedContract.operators(recipient), "revoke setApprovalForAll(false) should succeed");
    }

    function test_DangerousSelectors_PermitTransferFromUpgradeOwnership_RequireGuardian() public view {
        bytes memory permitCall = abi.encodeWithSignature(
            "permit(address,address,uint256,uint256,uint8,bytes32,bytes32)",
            ownerAddr,
            recipient,
            1000,
            block.timestamp + 100,
            uint8(27),
            bytes32(uint256(1)),
            bytes32(uint256(2))
        );
        (bool r1,) = policy.isRisky(address(account), address(trustedContract), 0, permitCall);
        assertTrue(r1, "permit must be risky");

        bytes memory tfCall = abi.encodeCall(MockTarget.transferFrom, (ownerAddr, recipient, 100));
        (bool r2,) = policy.isRisky(address(account), address(trustedContract), 0, tfCall);
        assertTrue(r2, "transferFrom must be risky");

        bytes memory upgCall = abi.encodeCall(MockTarget.upgradeTo, (recipient));
        (bool r3,) = policy.isRisky(address(account), address(trustedContract), 0, upgCall);
        assertTrue(r3, "upgradeTo must be risky");

        bytes memory ownCall = abi.encodeCall(MockTarget.transferOwnership, (recipient));
        (bool r4,) = policy.isRisky(address(account), address(trustedContract), 0, ownCall);
        assertTrue(r4, "transferOwnership must be risky");
    }

    function test_UnknownContractCall_RequiresGuardian() public {
        bytes memory data = abi.encodeCall(MockTarget.ping, (7));
        uint256 deadline = block.timestamp + 10 minutes;

        (bytes memory ecdsaSig,,) = _signDirect(address(unknownContract), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(unknownContract), 0, data, 0, deadline, ecdsaSig, "", "");

        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(unknownContract), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(unknownContract), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(unknownContract.counter(), 7, "unknown contract call should succeed with guardian");
    }

    // -------------------------------------------------------------------------
    // Self-Call & Stolen ECDSA Key Protection (QS-02)
    // -------------------------------------------------------------------------

    function test_SelfCallRotateGuardian_BlockedWithoutGuardian_SucceedsWithGuardian() public {
        bytes memory data = abi.encodeCall(PQGuardAccount.rotateGuardian, (newGuardianPkHash));
        uint256 deadline = block.timestamp + 10 minutes;

        // Even if someone added account to trustedTargets, self-call MUST remain risky!
        policy.setTrustedTarget(address(account), true);

        // Stolen ECDSA key tries to rotate guardian without ML-DSA-65 sig -> REVERT
        (bytes memory ecdsaSig,,) = _signDirect(address(account), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(account), 0, data, 0, deadline, ecdsaSig, "", "");

        // With valid guardian -> succeeds
        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(account), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(account), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(account.guardianPkHash(), newGuardianPkHash, "guardian should rotate with valid guardian sig");
    }

    function test_SelfCallSetPolicy_BlockedWithoutGuardian_SucceedsWithGuardian() public {
        RiskPolicy newPolicy = new RiskPolicy(address(this));
        bytes memory data = abi.encodeCall(PQGuardAccount.setPolicy, (address(newPolicy)));
        uint256 deadline = block.timestamp + 10 minutes;

        (bytes memory ecdsaSig,,) = _signDirect(address(account), 0, data, 0, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(account), 0, data, 0, deadline, ecdsaSig, "", "");

        (bytes memory ecdsaSig2, bytes memory gPk, bytes memory gSig) =
            _signDirect(address(account), 0, data, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(account), 0, data, 0, deadline, ecdsaSig2, gPk, gSig);
        assertEq(address(account.policy()), address(newPolicy), "policy should update with guardian");
    }

    function test_PolicyTargetCall_AlwaysRequiresGuardianEvenIfAllowlisted() public {
        // Transfer policy ownership to the smart account itself (production best practice)
        policy.transferOwnership(address(account));
        uint256 deadline = block.timestamp + 10 minutes;
        bytes memory acceptData = abi.encodeCall(policy.acceptOwnership, ());
        (bytes memory sig0, bytes memory pk0, bytes memory gSig0) =
            _signDirect(address(policy), 0, acceptData, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(policy), 0, acceptData, 0, deadline, sig0, pk0, gSig0);
        assertEq(policy.owner(), address(account), "account should now own policy");

        // Now even if someone calls setMaxSafeValue via ECDSA-only, it MUST fail without guardian
        bytes memory weakenData = abi.encodeCall(RiskPolicy.setMaxSafeValue, (1000 ether));
        (bytes memory ecdsaOnly,,) = _signDirect(address(policy), 0, weakenData, 1, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidGuardianPublicKey.selector);
        account.executeDirect(address(policy), 0, weakenData, 1, deadline, ecdsaOnly, "", "");
    }

    // -------------------------------------------------------------------------
    // ECDSA Malleability & Replay Protection (QS-06, QS-07)
    // -------------------------------------------------------------------------

    function test_ECDSAMalleability_HighS_Rejected() public {
        uint256 deadline = block.timestamp + 10 minutes;
        bytes32 directDigest = account.getDirectExecDigest(recipient, 0.01 ether, "", 0, deadline);
        bytes memory malleableSig = makeMalleableECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(directDigest));

        vm.expectRevert(PQGuardAccount.InvalidOwnerSignature.selector);
        account.executeDirect(recipient, 0.01 ether, "", 0, deadline, malleableSig, "", "");
    }

    function test_ReplayProtection_NonceChainAccountDeadline() public {
        uint256 deadline = block.timestamp + 10 minutes;
        (bytes memory sig0,,) = _signDirect(recipient, 0.01 ether, "", 0, deadline, OWNER_PK, false);

        // First call succeeds
        account.executeDirect(recipient, 0.01 ether, "", 0, deadline, sig0, "", "");

        // Reusing nonce 0 fails
        vm.expectRevert(abi.encodeWithSelector(PQGuardAccount.InvalidNonce.selector, 0, 1));
        account.executeDirect(recipient, 0.01 ether, "", 0, deadline, sig0, "", "");

        // Wrong chainId fails (sign on chain 196, execute on chain 1952)
        (bytes memory sigChain196,,) = _signDirect(recipient, 0.01 ether, "", 1, deadline, OWNER_PK, false);
        vm.chainId(1952);
        vm.expectRevert(PQGuardAccount.InvalidOwnerSignature.selector);
        account.executeDirect(recipient, 0.01 ether, "", 1, deadline, sigChain196, "", "");
        vm.chainId(196);

        // Wrong account fails (replay sig meant for account onto account2)
        PQGuardAccount account2 = factory.createAccount(ownerAddr, guardianPkHash, address(policy), 2);
        vm.deal(address(account2), 1 ether);
        (bytes memory sigAcc1,,) = _signDirect(recipient, 0.01 ether, "", 1, deadline, OWNER_PK, false);
        vm.expectRevert(PQGuardAccount.InvalidOwnerSignature.selector);
        account2.executeDirect(recipient, 0.01 ether, "", 0, deadline, sigAcc1, "", "");

        // Expired deadline fails
        vm.warp(deadline + 1);
        vm.expectRevert(abi.encodeWithSelector(PQGuardAccount.DeadlineExpired.selector, deadline, deadline + 1));
        account.executeDirect(recipient, 0.01 ether, "", 1, deadline, sigAcc1, "", "");
    }

    // -------------------------------------------------------------------------
    // ERC-4337 EntryPoint v0.7 validateUserOp Tests
    // -------------------------------------------------------------------------

    function test_ValidateUserOp_OnlyEntryPoint() public {
        PackedUserOperation memory userOp = _buildUserOp("", new bytes(65));
        vm.expectRevert(PQGuardAccount.OnlyEntryPoint.selector);
        account.validateUserOp(userOp, keccak256("op"), 0);
    }

    function test_ValidateUserOp_LowRisk_Returns0_AndPaysPrefund() public {
        bytes memory callData = abi.encodeCall(PQGuardAccount.execute, (recipient, 0.05 ether, ""));
        bytes32 userOpHash = keccak256("low-risk-userop");
        bytes memory ecdsaSig = signECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(userOpHash));
        PackedUserOperation memory userOp = _buildUserOp(callData, ecdsaSig);

        uint256 epBalBefore = entryPoint.balance;
        vm.prank(entryPoint);
        uint256 res = account.validateUserOp(userOp, userOpHash, 0.001 ether);

        assertEq(res, 0, "low-risk UserOp should validate with 0");
        assertEq(entryPoint.balance, epBalBefore + 0.001 ether, "prefund should be paid to EntryPoint");
    }

    function test_ValidateUserOp_HighS_Returns1() public {
        bytes memory callData = abi.encodeCall(PQGuardAccount.execute, (recipient, 0.05 ether, ""));
        bytes32 userOpHash = keccak256("malleable-userop");
        bytes memory malleableSig = makeMalleableECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(userOpHash));
        PackedUserOperation memory userOp = _buildUserOp(callData, malleableSig);

        vm.prank(entryPoint);
        uint256 res = account.validateUserOp(userOp, userOpHash, 0);
        assertEq(res, 1, "malleable high-s UserOp must fail validation");
    }

    function test_ValidateUserOp_Risky_FailsWithoutGuardian_SucceedsWithGuardian() public {
        bytes memory callData = abi.encodeCall(PQGuardAccount.execute, (recipient, 1 ether, ""));
        bytes32 userOpHash = keccak256("risky-userop");
        bytes memory ecdsaSig = signECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(userOpHash));

        // ECDSA-only -> returns 1
        PackedUserOperation memory opNoGuardian = _buildUserOp(callData, ecdsaSig);
        vm.prank(entryPoint);
        uint256 res1 = account.validateUserOp(opNoGuardian, userOpHash, 0);
        assertEq(res1, 1, "risky UserOp without guardian must return 1");

        // With valid ML-DSA-65 guardian -> returns 0
        bytes32 gDigest = account.getGuardianUserOpDigest(userOpHash);
        bytes memory gSig = signMockMLDSA65(guardianPk, gDigest);
        bytes memory bundle = account.encodeGuardianUserOpSignature(ecdsaSig, guardianPk, gSig);
        PackedUserOperation memory opWithGuardian = _buildUserOp(callData, bundle);

        vm.prank(entryPoint);
        uint256 res2 = account.validateUserOp(opWithGuardian, userOpHash, 0);
        assertEq(res2, 0, "risky UserOp with guardian must return 0");

        // Execute via EntryPoint succeeds
        vm.prank(entryPoint);
        account.execute(recipient, 1 ether, "");
        assertEq(recipient.balance, 1 ether, "EntryPoint execute should transfer 1 ETH");
    }

    function test_ValidateUserOp_NonExecuteSelectors_AlwaysRequireGuardian() public {
        // 1. executeBatch splitting 2 x 0.09 ether -> ALWAYS requires guardian
        address[] memory targets = new address[](2);
        uint256[] memory values = new uint256[](2);
        bytes[] memory datas = new bytes[](2);
        targets[0] = recipient;
        targets[1] = recipient;
        values[0] = 0.09 ether;
        values[1] = 0.09 ether;

        bytes memory batchCall = abi.encodeCall(PQGuardAccount.executeBatch, (targets, values, datas));
        bytes32 batchHash = keccak256("batch-userop");
        bytes memory ecdsaSig = signECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(batchHash));

        vm.prank(entryPoint);
        assertEq(account.validateUserOp(_buildUserOp(batchCall, ecdsaSig), batchHash, 0), 1, "batch needs guardian");

        bytes memory batchBundle = account.encodeGuardianUserOpSignature(
            ecdsaSig, guardianPk, signMockMLDSA65(guardianPk, account.getGuardianUserOpDigest(batchHash))
        );
        vm.prank(entryPoint);
        assertEq(account.validateUserOp(_buildUserOp(batchCall, batchBundle), batchHash, 0), 0, "batch ok w/ guardian");

        // 2. Direct rotateGuardian selector -> ALWAYS requires guardian
        bytes memory rotCall = abi.encodeCall(PQGuardAccount.rotateGuardian, (newGuardianPkHash));
        bytes32 rotHash = keccak256("rot-userop");
        bytes memory rotEcdsa = signECDSA(OWNER_PK, ECDSA.toEthSignedMessageHash(rotHash));
        vm.prank(entryPoint);
        assertEq(account.validateUserOp(_buildUserOp(rotCall, rotEcdsa), rotHash, 0), 1, "rotate needs guardian");
    }

    // -------------------------------------------------------------------------
    // 48h Timelocked Guardian Recovery (QS-09)
    // -------------------------------------------------------------------------

    function test_GuardianRecovery_Timelock_Cancel_Finalize() public {
        // Non-owner cannot initiate
        vm.expectRevert(PQGuardAccount.OnlyOwner.selector);
        account.initiateGuardianRecovery(newGuardianPkHash);

        // Owner initiates 48h recovery
        vm.prank(ownerAddr);
        account.initiateGuardianRecovery(newGuardianPkHash);
        assertEq(account.pendingGuardianPkHash(), newGuardianPkHash, "pending hash set");
        uint256 unlockTime = account.recoveryUnlockTime();
        assertEq(unlockTime, block.timestamp + 48 hours, "unlockTime should be +48h");

        // Too early finalize reverts
        vm.warp(unlockTime - 1);
        vm.prank(ownerAddr);
        vm.expectRevert(abi.encodeWithSelector(PQGuardAccount.RecoveryTimelockActive.selector, unlockTime, unlockTime - 1));
        account.finalizeGuardianRecovery();

        // Guardian cancels via authorized self-call
        bytes memory cancelData = abi.encodeCall(PQGuardAccount.cancelGuardianRecovery, ());
        uint256 deadline = block.timestamp + 1 hours;
        (bytes memory sigC, bytes memory pkC, bytes memory gSigC) =
            _signDirect(address(account), 0, cancelData, 0, deadline, OWNER_PK, true);
        account.executeDirect(address(account), 0, cancelData, 0, deadline, sigC, pkC, gSigC);
        assertEq(account.pendingGuardianPkHash(), bytes32(0), "recovery cancelled");

        // Re-initiate and finalize after 48h
        vm.prank(ownerAddr);
        account.initiateGuardianRecovery(newGuardianPkHash);
        vm.warp(block.timestamp + 48 hours);
        vm.prank(ownerAddr);
        account.finalizeGuardianRecovery();

        assertEq(account.guardianPkHash(), newGuardianPkHash, "guardian rotated via recovery");
        assertEq(account.pendingGuardianPkHash(), bytes32(0), "pending cleared");
    }

    // -------------------------------------------------------------------------
    // Factory & Deploy Script Safety (QS-01)
    // -------------------------------------------------------------------------

    function test_Factory_CounterfactualAddress_Idempotent() public {
        address predicted = factory.getAddress(ownerAddr, guardianPkHash, address(policy), 99);
        PQGuardAccount deployed = factory.createAccount(ownerAddr, guardianPkHash, address(policy), 99);
        assertEq(address(deployed), predicted, "CREATE2 address must match predicted");

        PQGuardAccount again = factory.createAccount(ownerAddr, guardianPkHash, address(policy), 99);
        assertEq(address(again), predicted, "second call must return existing account");
    }

    function test_DeployScript_RevertsWhenPrecompileInactive() public {
        // Clear precompile bytecode to simulate chain without active ML-DSA-65 precompile
        vm.etch(MLDSA65Verifier.ML_DSA_PRECOMPILE, "");
        Deploy deployScript = new Deploy();
        vm.expectRevert(Deploy.PrecompileNotActive.selector);
        deployScript.run();
    }

    function test_DeployScript_RevertsOnUnsupportedChainId() public {
        vm.chainId(1); // Ethereum mainnet (not X Layer)
        Deploy deployScript = new Deploy();
        vm.expectRevert(abi.encodeWithSelector(Deploy.UnsupportedChainId.selector, 1));
        deployScript.run();
    }

    // -------------------------------------------------------------------------
    // Fuzz Tests
    // -------------------------------------------------------------------------

    function testFuzz_RiskPolicy_NativeValueThreshold(address target, uint256 value) public view {
        vm.assume(target != address(account) && target != address(0));
        (bool risky,) = policy.isRisky(address(account), target, value, "");
        if (value > policy.maxSafeValue()) {
            assertTrue(risky, "value above threshold must be risky");
        } else {
            assertFalse(risky, "plain native transfer within threshold must be safe");
        }
    }

    function testFuzz_RiskPolicy_SelfCallAlwaysRisky(uint256 value, bytes calldata data) public view {
        (bool risky, string memory reason) = policy.isRisky(address(account), address(account), value, data);
        assertTrue(risky, "self-call must ALWAYS be risky");
        assertEq(reason, "SELF_CALL_PRIVILEGED", "reason must be SELF_CALL_PRIVILEGED");
    }

    function testFuzz_DirectNonce_WrongNonceRejected(uint256 wrongNonce) public {
        vm.assume(wrongNonce != 0);
        uint256 deadline = block.timestamp + 10 minutes;
        (bytes memory ecdsaSig,,) = _signDirect(recipient, 0.01 ether, "", wrongNonce, deadline, OWNER_PK, false);

        vm.expectRevert(abi.encodeWithSelector(PQGuardAccount.InvalidNonce.selector, wrongNonce, 0));
        account.executeDirect(recipient, 0.01 ether, "", wrongNonce, deadline, ecdsaSig, "", "");
    }
}
