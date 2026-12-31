// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Minimal Foundry Vm cheatcode interface (self-contained, zero external submodules).
interface Vm {
    function warp(uint256 newTimestamp) external;
    function roll(uint256 newHeight) external;
    function chainId(uint256 newChainId) external;
    function prank(address msgSender) external;
    function startPrank(address msgSender) external;
    function stopPrank() external;
    function deal(address account, uint256 newBalance) external;
    function etch(address target, bytes calldata newRuntimeBytecode) external;
    function addr(uint256 privateKey) external pure returns (address);
    function sign(uint256 privateKey, bytes32 digest) external pure returns (uint8 v, bytes32 r, bytes32 s);
    function expectRevert() external;
    function expectRevert(bytes4 revertData) external;
    function expectRevert(bytes calldata revertData) external;
    function assume(bool condition) external pure;
}

/// @notice Minimal assertion base for fast, deterministic Foundry tests.
abstract contract TestBase {
    Vm internal constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    uint256 internal constant SECP256K1_N =
        0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141;

    function assertTrue(bool condition, string memory err) internal pure {
        require(condition, err);
    }

    function assertFalse(bool condition, string memory err) internal pure {
        require(!condition, err);
    }

    function assertEq(uint256 a, uint256 b, string memory err) internal pure {
        require(a == b, err);
    }

    function assertEq(address a, address b, string memory err) internal pure {
        require(a == b, err);
    }

    function assertEq(bytes32 a, bytes32 b, string memory err) internal pure {
        require(a == b, err);
    }

    function assertEq(string memory a, string memory b, string memory err) internal pure {
        require(keccak256(bytes(a)) == keccak256(bytes(b)), err);
    }

    /// @notice Produces a standard 65-byte (r || s || v) ECDSA signature using Foundry's vm.sign.
    function signECDSA(uint256 privateKey, bytes32 ethSignedDigest) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, ethSignedDigest);
        return abi.encodePacked(r, s, v);
    }

    /// @notice Produces a malleable (high-s, flipped-v) ECDSA signature for testing EIP-2 rejection.
    function makeMalleableECDSA(uint256 privateKey, bytes32 ethSignedDigest) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, ethSignedDigest);
        bytes32 highS = bytes32(SECP256K1_N - uint256(s));
        uint8 flippedV = v == 27 ? 28 : 27;
        return abi.encodePacked(r, highS, flippedV);
    }

    /// @notice Generates a deterministic 1952-byte mock ML-DSA-65 public key for Foundry tests.
    function makeMockPk(bytes32 seed) internal pure returns (bytes memory pk) {
        pk = new bytes(1952);
        for (uint256 i = 0; i < 61; ++i) {
            bytes32 chunk = keccak256(abi.encodePacked("MOCK_PK", seed, i));
            assembly ("memory-safe") {
                mstore(add(add(pk, 0x20), mul(i, 32)), chunk)
            }
        }
    }

    /// @notice Generates a deterministic 3309-byte mock ML-DSA-65 signature accepted by MockMLDSA65Precompile.
    function signMockMLDSA65(bytes memory pk, bytes32 digest) internal pure returns (bytes memory sig) {
        sig = new bytes(3309);
        bytes32 tag = keccak256(abi.encodePacked("MOCK_ML_DSA_65_SIG", keccak256(pk), digest));
        assembly ("memory-safe") {
            mstore(add(sig, 0x20), tag)
        }
    }
}
