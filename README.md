# Hardhat 3 DeFi Project - Aave V3 Integration

This project demonstrates DeFi interactions with Aave V3 protocol on Ethereum mainnet using Hardhat 3 Beta, TypeScript, and ethers.js.

## Project Overview

This project includes:

- **Aave V3 Integration Script** (`scripts/aave_borrow.ts`): A comprehensive example demonstrating how to interact with Aave V3 protocol
- TypeScript configuration with full type safety
- Hardhat 3 Beta with mainnet fork capability
- Price feed integration with Chainlink oracles

### Aave Borrow Script Features

The `aave_borrow.ts` script demonstrates a complete DeFi workflow:

1. **WETH Deposit**: Converts ETH to WETH (Wrapped Ether)
2. **Supply Collateral**: Supplies WETH to Aave V3 as collateral
3. **Borrow Assets**: Borrows WETH from Aave using the supplied collateral
4. **Repay Loan**: Repays the borrowed amount plus interest
5. **Price Monitoring**: Fetches real-time ETH/USD prices from Chainlink
6. **Balance Tracking**: Displays WETH balances and user account data at each step

The script includes:

- Modular functions with TypeScript type definitions
- Comprehensive error handling and logging
- Real-time price conversions (USD ↔ ETH)
- Health factor and liquidation threshold monitoring

## Usage

### Running the Aave Borrow Script

To run the Aave V3 integration script on a mainnet fork:

```shell
npx hardhat run scripts/aave_borrow.ts --network mainnetFork
```

This command will:

1. Fork Ethereum mainnet locally
2. Execute the complete borrow/repay workflow
3. Display real-time account data, balances, and health factors
4. Show ETH prices and USD/ETH conversions

**Configuration**: You can modify amounts and parameters in the `CONFIG` object at the top of `scripts/aave_borrow.ts`:

- `DEPOSIT_AMOUNT`: ETH to deposit and wrap to WETH
- `SUPPLY_AMOUNT`: WETH to supply as collateral
- `BORROW_AMOUNT`: WETH to borrow
- `REPAY_AMOUNT`: WETH to repay (including interest)

### Running Tests

To run all the tests in the project, execute the following command:

```shell
npx hardhat test
```

You can also selectively run the Solidity or `mocha` tests:

```shell
npx hardhat test solidity
npx hardhat test mocha
```

### Make a deployment to Sepolia

This project includes an example Ignition module to deploy the contract. You can deploy this module to a locally simulated chain or to Sepolia.

To run the deployment to a local chain:

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
```

To run the deployment to Sepolia, you need an account with funds to send the transaction. The provided Hardhat configuration includes a Configuration Variable called `SEPOLIA_PRIVATE_KEY`, which you can use to set the private key of the account you want to use.

You can set the `SEPOLIA_PRIVATE_KEY` variable using the `hardhat-keystore` plugin or by setting it as an environment variable.

To set the `SEPOLIA_PRIVATE_KEY` config variable using `hardhat-keystore`:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

After setting the variable, you can run the deployment with the Sepolia network:

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```
