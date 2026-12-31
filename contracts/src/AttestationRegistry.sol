// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Ownable2Step} from "./utils/Ownable2Step.sol";

/// @title AttestationRegistry
/// @notice Ownable2Step registry of trusted ML-DSA-65 risk-attestation signer public key hashes.
contract AttestationRegistry is Ownable2Step {
    mapping(bytes32 => bool) private _trustedSigners;

    event SignerAdded(bytes32 indexed pkHash);
    event SignerRevoked(bytes32 indexed pkHash);

    error InvalidPublicKeyHash();

    constructor(address initialOwner) Ownable2Step(initialOwner) {}

    /// @notice Registers a trusted ML-DSA-65 signer by its keccak256(pk) hash.
    function addSigner(bytes32 pkHash) external onlyOwner {
        if (pkHash == bytes32(0)) {
            revert InvalidPublicKeyHash();
        }
        _trustedSigners[pkHash] = true;
        emit SignerAdded(pkHash);
    }

    /// @notice Revokes an ML-DSA-65 signer public key hash.
    function revokeSigner(bytes32 pkHash) external onlyOwner {
        if (pkHash == bytes32(0)) {
            revert InvalidPublicKeyHash();
        }
        _trustedSigners[pkHash] = false;
        emit SignerRevoked(pkHash);
    }

    /// @notice Returns true if the given ML-DSA-65 public key hash is currently trusted.
    function isTrusted(bytes32 pkHash) external view returns (bool) {
        return _trustedSigners[pkHash];
    }
}
