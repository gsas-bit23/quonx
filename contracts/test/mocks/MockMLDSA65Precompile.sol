// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title MockMLDSA65Precompile
/// @notice TEST-ONLY mock of the native X Layer ML-DSA-65 precompile (0x786c617965720000000000000000000000000100).
/// @dev Strictly resides under `test/mocks/` and is etched via `vm.etch` in Foundry unit tests ONLY.
///      NEVER deployed in `src/` or `script/`.
contract MockMLDSA65Precompile {
    uint256 internal constant PK_LEN = 1952;
    uint256 internal constant SIG_LEN = 3309;
    uint256 internal constant MIN_INPUT_LEN = 5261;

    fallback() external payable {
        // Precompile expects abi.encodePacked(pk[1952], sig[3309], msg[>=0])
        if (msg.data.length < MIN_INPUT_LEN) {
            bytes memory zero = abi.encode(uint256(0));
            assembly ("memory-safe") {
                return(add(zero, 0x20), 32)
            }
        }

        bytes calldata pk = msg.data[:PK_LEN];
        bytes calldata sig = msg.data[PK_LEN:MIN_INPUT_LEN];
        bytes calldata message = msg.data[MIN_INPUT_LEN:];

        bool valid = false;
        if (message.length == 32) {
            bytes32 msgDigest = bytes32(message);
            bytes32 expectedTag = keccak256(abi.encodePacked("MOCK_ML_DSA_65_SIG", keccak256(pk), msgDigest));
            bytes32 providedTag = bytes32(sig[:32]);
            valid = (providedTag == expectedTag);
        }

        bytes memory out = abi.encode(valid ? uint256(1) : uint256(0));
        assembly ("memory-safe") {
            return(add(out, 0x20), 32)
        }
    }
}
