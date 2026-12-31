// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {AttestationRegistry} from "./AttestationRegistry.sol";
import {MLDSA65Verifier} from "./libraries/MLDSA65Verifier.sol";

/// @title PQAttestationGuard
/// @notice Reusable abstract guard contract enabling dApps to require post-quantum (ML-DSA-65)
///         risk attestations before executing sensitive actions.
abstract contract PQAttestationGuard {
    enum Verdict {
        SAFE,
        CAUTION,
        DANGER
    }

    struct RiskAttestation {
        address caller;
        address target;
        bytes32 callDataHash;
        Verdict verdict;
        uint256 expiry;
        uint256 nonce;
        uint256 chainId;
        bytes32 signerPkHash;
    }

    /// @notice Domain-separated typehash for RiskAttestation digest calculation.
    bytes32 public constant ATTESTATION_TYPEHASH = keccak256(
        "QuantumShieldRiskAttestation(uint256 chainId,address target,address caller,bytes32 callDataHash,uint8 verdict,uint256 expiry,uint256 nonce,bytes32 signerPkHash)"
    );

    /// @notice Registry of trusted ML-DSA-65 attestation signer public key hashes.
    AttestationRegistry public immutable registry;

    /// @notice Replay protection mapping of consumed attestation digests.
    mapping(bytes32 => bool) public usedAttestations;

    event AttestationVerified(
        bytes32 indexed digest, address indexed caller, bytes32 indexed signerPkHash, uint256 nonce
    );

    error InvalidRegistryAddress();
    error UnsafeVerdict(Verdict verdict);
    error AttestationExpired(uint256 expiry, uint256 currentTimestamp);
    error InvalidChainId(uint256 provided, uint256 expected);
    error InvalidTarget(address provided, address expected);
    error InvalidCaller(address provided, address expected);
    error CallDataHashMismatch(bytes32 provided, bytes32 expected);
    error SignerPkHashMismatch();
    error UntrustedSigner(bytes32 signerPkHash);
    error AttestationAlreadyUsed(bytes32 digest);
    error InvalidPQSignature();

    constructor(address _registry) {
        if (_registry == address(0)) {
            revert InvalidRegistryAddress();
        }
        registry = AttestationRegistry(_registry);
    }

    /// @notice Computes the domain-separated 32-byte digest signed by the ML-DSA-65 attestation signer.
    function computeAttestationDigest(RiskAttestation calldata att) public pure returns (bytes32) {
        return keccak256(
            abi.encode(
                ATTESTATION_TYPEHASH,
                att.chainId,
                att.target,
                att.caller,
                att.callDataHash,
                uint8(att.verdict),
                att.expiry,
                att.nonce,
                att.signerPkHash
            )
        );
    }

    /// @notice Verifies that a RiskAttestation is SAFE, unexpired, bound to chain/target/caller/calldata,
    ///         not previously replayed, and validly signed with ML-DSA-65 by a trusted registry signer.
    function _requireSafeAttestation(
        RiskAttestation calldata att,
        bytes calldata signerPk,
        bytes calldata signerSig,
        bytes32 expectedCallDataHash
    ) internal {
        if (att.verdict != Verdict.SAFE) {
            revert UnsafeVerdict(att.verdict);
        }
        if (block.timestamp > att.expiry) {
            revert AttestationExpired(att.expiry, block.timestamp);
        }
        if (att.chainId != block.chainid) {
            revert InvalidChainId(att.chainId, block.chainid);
        }
        if (att.target != address(this)) {
            revert InvalidTarget(att.target, address(this));
        }
        if (att.caller != msg.sender) {
            revert InvalidCaller(att.caller, msg.sender);
        }
        if (att.callDataHash != expectedCallDataHash) {
            revert CallDataHashMismatch(att.callDataHash, expectedCallDataHash);
        }
        if (keccak256(signerPk) != att.signerPkHash) {
            revert SignerPkHashMismatch();
        }
        if (!registry.isTrusted(att.signerPkHash)) {
            revert UntrustedSigner(att.signerPkHash);
        }

        bytes32 digest = computeAttestationDigest(att);
        if (usedAttestations[digest]) {
            revert AttestationAlreadyUsed(digest);
        }
        usedAttestations[digest] = true;

        if (!MLDSA65Verifier.verify(signerPk, signerSig, digest)) {
            revert InvalidPQSignature();
        }

        emit AttestationVerified(digest, att.caller, att.signerPkHash, att.nonce);
    }
}
