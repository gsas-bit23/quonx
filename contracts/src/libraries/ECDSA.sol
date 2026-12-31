// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title ECDSA
/// @notice Strict EIP-2 malleable-resistant ECDSA signature recovery library.
library ECDSA {
    /// @notice Half of secp256k1 curve order n (EIP-2 lower-S bound).
    uint256 internal constant SECP256K1N_HALF =
        0x7FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF5D576E7357A4501DDFE92F46681B20A0;

    /// @notice Recovers signer from a 65-byte (r || s || v) signature with strict malleability checks.
    /// @dev Returns address(0) on any invalid length, high-s, invalid v, or zero recovery.
    function tryRecover(bytes32 hash, bytes memory signature) internal pure returns (address signer) {
        if (signature.length != 65) {
            return address(0);
        }

        bytes32 r;
        bytes32 s;
        uint8 v;
        assembly ("memory-safe") {
            r := mload(add(signature, 0x20))
            s := mload(add(signature, 0x40))
            v := byte(0, mload(add(signature, 0x60)))
        }

        if (uint256(s) > SECP256K1N_HALF) {
            return address(0);
        }
        if (v != 27 && v != 28) {
            return address(0);
        }

        signer = ecrecover(hash, v, r, s);
    }

    /// @notice Computes the EIP-191 Ethereum Signed Message hash for a 32-byte digest.
    function toEthSignedMessageHash(bytes32 hash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", hash));
    }
}
