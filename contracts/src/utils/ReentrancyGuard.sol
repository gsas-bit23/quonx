// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @title ReentrancyGuard
/// @notice Gas-efficient reentrancy lock using non-zero sentinel values.
abstract contract ReentrancyGuard {
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;

    uint256 private _locked = _NOT_ENTERED;

    error ReentrancyGuardReentrantCall();

    modifier nonReentrant() {
        if (_locked == _ENTERED) {
            revert ReentrancyGuardReentrantCall();
        }
        _locked = _ENTERED;
        _;
        _locked = _NOT_ENTERED;
    }
}
