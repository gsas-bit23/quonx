// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title MLDSA65Verifier
/// @notice Verifies FIPS-204 ML-DSA-65 post-quantum signatures via the native X Layer precompile.
/// @dev The precompile address is strictly hardcoded to prevent mock substitution on mainnet or testnet.
library MLDSA65Verifier {
    /// @notice Native X Layer ML-DSA-65 verification precompile.
    address internal constant ML_DSA_PRECOMPILE = 0x786C617965720000000000000000000000000100;

    /// @notice Native X Layer SLH-DSA-SHA2-128s verification precompile (reference constant).
    address internal constant SLH_DSA_PRECOMPILE = 0x786C617965720000000000000000000000000101;

    /// @notice Exact byte length of an ML-DSA-65 public key (FIPS-204).
    uint256 internal constant PK_LEN = 1952;

    /// @notice Exact byte length of an ML-DSA-65 signature (FIPS-204).
    uint256 internal constant SIG_LEN = 3309;

    /// @notice Minimum byte length accepted by the X Layer ML-DSA-65 precompile (PK_LEN + SIG_LEN).
    uint256 internal constant MIN_INPUT_LEN = 5261;

    /// @notice Expected precompile return word length (32 bytes).
    uint256 internal constant OUTPUT_LEN = 32;

    /// @notice Verifies an ML-DSA-65 signature over a 32-byte digest using the hardcoded X Layer precompile.
    /// @param pk 1952-byte ML-DSA-65 public key.
    /// @param sig 3309-byte ML-DSA-65 signature.
    /// @param digest 32-byte message digest.
    /// @return valid True iff precompile call succeeds, returns 32 bytes, and word equals 1.
    function verify(bytes memory pk, bytes memory sig, bytes32 digest) internal view returns (bool valid) {
        if (pk.length != PK_LEN || sig.length != SIG_LEN) {
            return false;
        }

        bytes memory input = abi.encodePacked(pk, sig, digest);
        (bool ok, bytes memory out) = ML_DSA_PRECOMPILE.staticcall(input);
        if (!ok || out.length != OUTPUT_LEN) {
            return false;
        }

        return uint256(bytes32(out)) == 1;
    }

    /// @notice Probes the hardcoded ML-DSA-65 precompile to confirm it is active on the current chain.
    /// @dev An inactive address returns empty output (0x); an active precompile returns a 32-byte word (0 or 1).
    /// @return active True iff staticcall with 5293 zero bytes succeeds and returns a 32-byte word.
    function isPrecompileActive() internal view returns (bool active) {
        bytes memory probeInput = new bytes(MIN_INPUT_LEN + 32);
        (bool ok, bytes memory out) = ML_DSA_PRECOMPILE.staticcall(probeInput);
        return ok && out.length == OUTPUT_LEN;
    }
}
