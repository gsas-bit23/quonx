// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice Standard ERC-4337 v0.7 PackedUserOperation structure.
/// @dev Matches EntryPoint v0.7 deployed on X Layer at 0x0000000071727De22E5E9d8BAf0edAc6f37da032.
struct PackedUserOperation {
    address sender;
    uint256 nonce;
    bytes initCode;
    bytes callData;
    bytes32 accountGasLimits;
    uint256 preVerificationGas;
    bytes32 gasFees;
    bytes paymasterAndData;
    bytes signature;
}

/// @notice Standard ERC-4337 v0.7 Account validation interface.
interface IAccount {
    /// @notice Validate user's signature and nonce.
    /// @param userOp The operation that is about to be executed.
    /// @param userOpHash Hash of the user's request data. Can be used as the basis for signature.
    /// @param missingAccountFunds Missing funds on the account's deposit in the entrypoint.
    /// @return validationData 0 for valid signature, 1 for signature failure (or packed time range).
    function validateUserOp(
        PackedUserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 missingAccountFunds
    ) external returns (uint256 validationData);
}

/// @notice Minimal ERC-4337 v0.7 EntryPoint interface.
interface IEntryPointV07 {
    function getNonce(address sender, uint192 key) external view returns (uint256 nonce);
    function balanceOf(address account) external view returns (uint256);
    function depositTo(address account) external payable;
}
