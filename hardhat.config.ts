import hardhatToolboxMochaEthersPlugin from '@nomicfoundation/hardhat-toolbox-mocha-ethers';
import { configVariable, defineConfig } from 'hardhat/config';
import dotenv from 'dotenv';
dotenv.config();
const MAINNET_RPC_URL = process.env.MAINNET_RPC_URL || '';
export default defineConfig({
    plugins: [hardhatToolboxMochaEthersPlugin],
    solidity: {
        profiles: {
            default: {
                compilers: [
                    {
                        version: '0.8.28',
                    },
                    {
                        version: '0.4.18',
                    },
                ],
            },
            production: {
                version: '0.8.28',
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200,
                    },
                },
            },
        },
    },
    networks: {
        localhost: {
            type: 'http',
            chainType: 'l1',
            url: 'http://127.0.1:8545',
        },
        mainnetFork: {
            type: 'edr-simulated',
            chainType: 'l1',
            forking: {
                url: MAINNET_RPC_URL,
            },
        },
        sepolia: {
            type: 'http',
            chainType: 'l1',
            url: configVariable('SEPOLIA_RPC_URL'),
            accounts: [configVariable('SEPOLIA_PRIVATE_KEY')],
        },
    },
});
