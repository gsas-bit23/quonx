// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {AttestationRegistry} from "../src/AttestationRegistry.sol";
import {MLDSA65Verifier} from "../src/libraries/MLDSA65Verifier.sol";
import {PQGuardFactory} from "../src/PQGuardFactory.sol";
import {RiskPolicy} from "../src/RiskPolicy.sol";
import {SampleProtectedVault} from "../src/SampleProtectedVault.sol";

interface VmDeploy {
    function envUint(string calldata name) external view returns (uint256);
    function envOr(string calldata name, bool defaultValue) external view returns (bool);
    function addr(uint256 privateKey) external pure returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @title Deploy
/// @notice Mainnet-safe deployment script for QuantumShield on X Layer Mainnet (196) and Testnet (1952).
/// @dev Strictly refuses to deploy any mock precompile, enforces chainId allowlist, and probes
///      the native ML-DSA-65 precompile before broadcasting any transactions.
contract Deploy {
    VmDeploy internal constant vm = VmDeploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    uint256 internal constant XLAYER_MAINNET_CHAIN_ID = 196;
    uint256 internal constant XLAYER_TESTNET_CHAIN_ID = 1952;
    uint256 internal constant LOCAL_ANVIL_CHAIN_ID = 31337;

    address internal constant ENTRYPOINT_V07 = 0x0000000071727De22E5E9d8BAf0edAc6f37da032;

    error UnsupportedChainId(uint256 chainId);
    error PrecompileNotActive();

    struct DeployedAddresses {
        address attestationRegistry;
        address riskPolicy;
        address factory;
        address sampleVault;
    }

    function run() external returns (DeployedAddresses memory deployed) {
        // 1. Enforce target chainId allowlist (X Layer Mainnet 196 or Testnet 1952).
        bool allowLocalAnvil = vm.envOr("ALLOW_LOCAL_ANVIL", false);
        bool validChain = block.chainid == XLAYER_MAINNET_CHAIN_ID || block.chainid == XLAYER_TESTNET_CHAIN_ID
            || (allowLocalAnvil && block.chainid == LOCAL_ANVIL_CHAIN_ID);
        if (!validChain) {
            revert UnsupportedChainId(block.chainid);
        }

        // 2. Probe the hardcoded ML-DSA-65 precompile with a 5293-byte dummy input.
        //    An inactive precompile returns empty output (0x); active returns a 32-byte word.
        bytes memory dummyInput = new bytes(MLDSA65Verifier.MIN_INPUT_LEN + 32);
        (bool ok, bytes memory out) = MLDSA65Verifier.ML_DSA_PRECOMPILE.staticcall(dummyInput);
        if (!ok || out.length != MLDSA65Verifier.OUTPUT_LEN) {
            revert PrecompileNotActive();
        }

        // 3. Load deployer private key strictly from environment variable (never hardcoded).
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        AttestationRegistry registry = new AttestationRegistry(deployer);
        RiskPolicy policy = new RiskPolicy(deployer);
        PQGuardFactory factory = new PQGuardFactory(ENTRYPOINT_V07);
        SampleProtectedVault vault = new SampleProtectedVault(address(registry));

        vm.stopBroadcast();

        deployed = DeployedAddresses({
            attestationRegistry: address(registry),
            riskPolicy: address(policy),
            factory: address(factory),
            sampleVault: address(vault)
        });
    }
}
