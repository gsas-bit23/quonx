// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {AttestationRegistry} from "../src/AttestationRegistry.sol";
import {MLDSA65Verifier} from "../src/libraries/MLDSA65Verifier.sol";
import {PQAttestationGuard} from "../src/PQAttestationGuard.sol";
import {SampleProtectedVault} from "../src/SampleProtectedVault.sol";
import {MockMLDSA65Precompile} from "./mocks/MockMLDSA65Precompile.sol";
import {TestBase} from "./utils/TestBase.sol";

contract PQAttestationGuardTest is TestBase {
    AttestationRegistry internal registry;
    SampleProtectedVault internal vault;

    address internal alice = address(0x1111);
    address internal bob = address(0x2222);

    bytes internal signerPk;
    bytes32 internal signerPkHash;

    function setUp() public {
        vm.chainId(196);
        vm.warp(1_700_000_000);

        MockMLDSA65Precompile mockPrecompile = new MockMLDSA65Precompile();
        vm.etch(MLDSA65Verifier.ML_DSA_PRECOMPILE, address(mockPrecompile).code);

        registry = new AttestationRegistry(address(this));
        vault = new SampleProtectedVault(address(registry));

        signerPk = makeMockPk(keccak256("ATTESTATION_SIGNER_1"));
        signerPkHash = keccak256(signerPk);
        registry.addSigner(signerPkHash);

        vm.deal(alice, 5 ether);
        vm.prank(alice);
        vault.deposit{value: 2 ether}();
    }

    function _makeSignedAttestation(
        address caller,
        address target,
        bytes32 callDataHash,
        PQAttestationGuard.Verdict verdict,
        uint256 expiry,
        uint256 nonce,
        uint256 chainId,
        bytes memory pk
    ) internal view returns (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) {
        att = PQAttestationGuard.RiskAttestation({
            caller: caller,
            target: target,
            callDataHash: callDataHash,
            verdict: verdict,
            expiry: expiry,
            nonce: nonce,
            chainId: chainId,
            signerPkHash: keccak256(pk)
        });
        bytes32 digest = vault.computeAttestationDigest(att);
        sig = signMockMLDSA65(pk, digest);
    }

    function test_ValidSafeAttestation_WithdrawSucceeds() public {
        uint256 amount = 1 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);
        (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 1, 196, signerPk
        );

        uint256 beforeBal = alice.balance;
        vm.prank(alice);
        vault.protectedWithdraw(amount, att, signerPk, sig);

        assertEq(alice.balance, beforeBal + amount, "alice should receive withdrawn ETH");
        assertEq(vault.balances(alice), 1 ether, "vault balance should decrease");
    }

    function test_CautionAndDangerVerdicts_Revert() public {
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);

        (PQAttestationGuard.RiskAttestation memory attCaution, bytes memory sigC) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.CAUTION, block.timestamp + 300, 2, 196, signerPk
        );
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PQAttestationGuard.UnsafeVerdict.selector, PQAttestationGuard.Verdict.CAUTION)
        );
        vault.protectedWithdraw(amount, attCaution, signerPk, sigC);

        (PQAttestationGuard.RiskAttestation memory attDanger, bytes memory sigD) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.DANGER, block.timestamp + 300, 3, 196, signerPk
        );
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PQAttestationGuard.UnsafeVerdict.selector, PQAttestationGuard.Verdict.DANGER)
        );
        vault.protectedWithdraw(amount, attDanger, signerPk, sigD);
    }

    function test_ExpiredAttestation_Reverts() public {
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);
        uint256 expiry = block.timestamp - 1;
        (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, expiry, 4, 196, signerPk
        );

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PQAttestationGuard.AttestationExpired.selector, expiry, block.timestamp)
        );
        vault.protectedWithdraw(amount, att, signerPk, sig);
    }

    function test_ReplayedAttestation_Reverts() public {
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);
        (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 5, 196, signerPk
        );

        bytes32 digest = vault.computeAttestationDigest(att);

        vm.prank(alice);
        vault.protectedWithdraw(amount, att, signerPk, sig);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PQAttestationGuard.AttestationAlreadyUsed.selector, digest));
        vault.protectedWithdraw(amount, att, signerPk, sig);
    }

    function test_RevokedSigner_Reverts() public {
        registry.revokeSigner(signerPkHash);
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);
        (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 6, 196, signerPk
        );

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PQAttestationGuard.UntrustedSigner.selector, signerPkHash));
        vault.protectedWithdraw(amount, att, signerPk, sig);
    }

    function test_WrongCallerTargetChainCalldata_AllRevert() public {
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);

        // Wrong caller (signed for bob, called by alice)
        (PQAttestationGuard.RiskAttestation memory attCaller, bytes memory sig1) = _makeSignedAttestation(
            bob, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 7, 196, signerPk
        );
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PQAttestationGuard.InvalidCaller.selector, bob, alice));
        vault.protectedWithdraw(amount, attCaller, signerPk, sig1);

        // Wrong target
        (PQAttestationGuard.RiskAttestation memory attTarget, bytes memory sig2) = _makeSignedAttestation(
            alice, address(0x9999), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 8, 196, signerPk
        );
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PQAttestationGuard.InvalidTarget.selector, address(0x9999), address(vault)));
        vault.protectedWithdraw(amount, attTarget, signerPk, sig2);

        // Wrong chainId
        (PQAttestationGuard.RiskAttestation memory attChain, bytes memory sig3) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 9, 1952, signerPk
        );
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(PQAttestationGuard.InvalidChainId.selector, 1952, 196));
        vault.protectedWithdraw(amount, attChain, signerPk, sig3);

        // Wrong calldata hash (signed for 0.5 ether, withdrawing 1 ether)
        (PQAttestationGuard.RiskAttestation memory attAmt, bytes memory sig4) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 10, 196, signerPk
        );
        bytes32 expected1Eth = vault.getWithdrawCallDataHash(1 ether);
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(PQAttestationGuard.CallDataHashMismatch.selector, callHash, expected1Eth)
        );
        vault.protectedWithdraw(1 ether, attAmt, signerPk, sig4);
    }

    function test_InvalidSignature_AndInactivePrecompile_Revert() public {
        uint256 amount = 0.5 ether;
        bytes32 callHash = vault.getWithdrawCallDataHash(amount);
        (PQAttestationGuard.RiskAttestation memory att, bytes memory sig) = _makeSignedAttestation(
            alice, address(vault), callHash, PQAttestationGuard.Verdict.SAFE, block.timestamp + 300, 11, 196, signerPk
        );

        // Corrupt 1 byte of signature
        bytes memory badSig = abi.encodePacked(sig);
        badSig[0] = bytes1(uint8(badSig[0]) ^ 0xff);
        vm.prank(alice);
        vm.expectRevert(PQAttestationGuard.InvalidPQSignature.selector);
        vault.protectedWithdraw(amount, att, signerPk, badSig);

        // Inactive precompile returns empty bytes -> must fail closed
        vm.etch(MLDSA65Verifier.ML_DSA_PRECOMPILE, "");
        vm.prank(alice);
        vm.expectRevert(PQAttestationGuard.InvalidPQSignature.selector);
        vault.protectedWithdraw(amount, att, signerPk, sig);
    }

    function test_Registry_Ownable2Step() public {
        registry.transferOwnership(alice);
        assertEq(registry.owner(), address(this), "owner unchanged until accepted");
        assertEq(registry.pendingOwner(), alice, "pendingOwner set");

        vm.prank(alice);
        registry.acceptOwnership();
        assertEq(registry.owner(), alice, "ownership transferred");
    }
}
