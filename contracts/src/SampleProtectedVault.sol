// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {PQAttestationGuard} from "./PQAttestationGuard.sol";
import {ReentrancyGuard} from "./utils/ReentrancyGuard.sol";

/// @title SampleProtectedVault
/// @notice Demo dApp vault protected by PQAttestationGuard, requiring a fresh SAFE ML-DSA-65
///         risk attestation on withdrawals.
contract SampleProtectedVault is PQAttestationGuard, ReentrancyGuard {
    mapping(address => uint256) public balances;

    event Deposited(address indexed account, uint256 amount);
    event Withdrawn(address indexed account, uint256 amount);

    error ZeroAmount();
    error InsufficientBalance(uint256 available, uint256 requested);
    error TransferFailed();

    constructor(address _registry) PQAttestationGuard(_registry) {}

    /// @notice Deposits native OKB/ETH into the vault.
    function deposit() external payable {
        if (msg.value == 0) {
            revert ZeroAmount();
        }
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    /// @notice Computes the expected callDataHash for a protectedWithdraw call.
    function getWithdrawCallDataHash(uint256 amount) public pure returns (bytes32) {
        return keccak256(abi.encodeWithSelector(this.protectedWithdraw.selector, amount));
    }

    /// @notice Withdraws native OKB/ETH only when accompanied by a valid SAFE ML-DSA-65 risk attestation.
    function protectedWithdraw(
        uint256 amount,
        RiskAttestation calldata att,
        bytes calldata signerPk,
        bytes calldata signerSig
    ) external nonReentrant {
        if (amount == 0) {
            revert ZeroAmount();
        }
        uint256 bal = balances[msg.sender];
        if (bal < amount) {
            revert InsufficientBalance(bal, amount);
        }

        bytes32 expectedCallDataHash = getWithdrawCallDataHash(amount);
        _requireSafeAttestation(att, signerPk, signerSig, expectedCallDataHash);

        balances[msg.sender] = bal - amount;

        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) {
            revert TransferFailed();
        }

        emit Withdrawn(msg.sender, amount);
    }
}
