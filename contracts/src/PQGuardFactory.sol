// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {PQGuardAccount} from "./PQGuardAccount.sol";

/// @title PQGuardFactory
/// @notice Deterministic CREATE2 factory for deploying QuantumShield PQGuardAccount instances.
contract PQGuardFactory {
    address public immutable entryPoint;

    event AccountCreated(
        address indexed account,
        address indexed owner,
        bytes32 indexed guardianPkHash,
        address policy,
        uint256 salt
    );

    constructor(address _entryPoint) {
        entryPoint = _entryPoint == address(0) ? 0x0000000071727De22E5E9d8BAf0edAc6f37da032 : _entryPoint;
    }

    /// @notice Deploys a PQGuardAccount via CREATE2, or returns the existing account if already deployed.
    function createAccount(address owner, bytes32 guardianPkHash, address policy, uint256 salt)
        external
        returns (PQGuardAccount account)
    {
        address predicted = getAddress(owner, guardianPkHash, policy, salt);
        if (predicted.code.length > 0) {
            return PQGuardAccount(payable(predicted));
        }

        account = new PQGuardAccount{salt: bytes32(salt)}(entryPoint, owner, guardianPkHash, policy);
        emit AccountCreated(address(account), owner, guardianPkHash, policy, salt);
    }

    /// @notice Computes the counterfactual CREATE2 address for a PQGuardAccount.
    function getAddress(address owner, bytes32 guardianPkHash, address policy, uint256 salt)
        public
        view
        returns (address)
    {
        bytes memory initCode = abi.encodePacked(
            type(PQGuardAccount).creationCode, abi.encode(entryPoint, owner, guardianPkHash, policy)
        );
        bytes32 hash = keccak256(abi.encodePacked(bytes1(0xff), address(this), bytes32(salt), keccak256(initCode)));
        return address(uint160(uint256(hash)));
    }
}
