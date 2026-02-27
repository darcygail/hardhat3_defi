import hre from 'hardhat';
import { networkConfig } from '../helper.hardhat.config.js';
import { AaveV3Ethereum } from '@aave-dao/aave-address-book';
import type { HardhatEthers, HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/types';
// Configuration parameters
const CONFIG = {
    DEPOSIT_AMOUNT: '50', // Amount of ETH to deposit
    APPROVE_AMOUNT: '50', // Amount to approve for pool
    SUPPLY_AMOUNT: '20', // Amount to supply as collateral
    BORROW_AMOUNT: '10', // Amount to borrow
    REPAY_AMOUNT: '12', // Amount to repay
    INTEREST_RATE_MODE: 2, // Variable interest rate mode
    REFERRAL_CODE: 0, // Referral code
};

async function main() {
    // Initialize connection and accounts
    const { ethers, signers, account, networkName, wethAddress } = await initializeConnection();

    // Get price information
    const ethPrice = await getPriceInfo(ethers);

    // Deposit ETH and get WETH
    const wethToken = await depositWETH(
        ethers,
        wethAddress,
        signers,
        account,
        CONFIG.DEPOSIT_AMOUNT,
    );

    // Get Aave Pool contract
    const { pool, poolAddress } = await getAavePool(ethers, account);

    // Approve WETH for pool
    await approveWETH(ethers, wethToken, poolAddress, CONFIG.APPROVE_AMOUNT);

    // Supply WETH as collateral
    await supplyCollateral(ethers, pool, wethToken, account, CONFIG.SUPPLY_AMOUNT);
    await printWETHBalance(ethers, wethToken, account);

    // Print user data after supplying
    const userData = await pool.getUserAccountData(account.address);
    console.log('\n=== User Data After Supplying ===');
    formatedPrintUserData(ethers, userData, ethPrice);

    // Borrow WETH from Aave
    await borrowFromAave(
        ethers,
        wethToken,
        pool,
        account,
        CONFIG.BORROW_AMOUNT,
        CONFIG.INTEREST_RATE_MODE,
        CONFIG.REFERRAL_CODE,
    );
    await printWETHBalance(ethers, wethToken, account);

    // Print user data after borrowing
    const borrowUserData = await pool.getUserAccountData(account.address);
    console.log('\n=== User Data After Borrowing ===');
    formatedPrintUserData(ethers, borrowUserData, ethPrice);

    // Repay borrowed amount
    await repayToAave(
        ethers,
        wethToken,
        pool,
        account,
        CONFIG.REPAY_AMOUNT,
        CONFIG.INTEREST_RATE_MODE,
    );
    await printWETHBalance(ethers, wethToken, account);

    // Print user data after repaying
    const repayUserData = await pool.getUserAccountData(account.address);
    console.log('\n=== User Data After Repaying ===');
    formatedPrintUserData(ethers, repayUserData, ethPrice);
}

async function initializeConnection(): Promise<{
    ethers: HardhatEthers;
    signers: HardhatEthersSigner[];
    account: HardhatEthersSigner;
    networkName: string;
    wethAddress: string;
}> {
    const connection = await hre.network.connect();
    const ethers = connection.ethers;
    const signers = await ethers.getSigners();
    const account = signers[0];
    const networkName = connection.networkName;

    console.log(`✓ Connected to network ${networkName}`);
    console.log(`✓ Account: ${account.address}`);

    const wethAddress = networkConfig[networkName].wethToken;
    console.log(`✓ WETH address: ${wethAddress}`);

    return { ethers, signers, account, networkName, wethAddress };
}

async function getPriceInfo(ethers: HardhatEthers): Promise<number> {
    console.log('\n=== Fetching Price Info ===');

    const priceFeed = await ethers.getContractAt(
        [
            'function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)',
            'function decimals() view returns (uint8)',
        ],
        '0x5f4eC3Df9cbd43714FE2740f5E3616155c5b8419',
    );

    const [, price] = await priceFeed.latestRoundData();
    const decimals = await priceFeed.decimals();
    const priceInUSD = ethers.formatUnits(price, decimals);

    console.log(`✓ ETH/USD Price: $${priceInUSD}`);
    return parseFloat(priceInUSD);
}

async function depositWETH(
    ethers: HardhatEthers,
    wethAddress: string,
    signers: HardhatEthersSigner[],
    account: HardhatEthersSigner,
    depositAmount: string,
) {
    console.log('\n=== Depositing ETH for WETH ===');

    const wethToken = await ethers.getContractAt('WETH9', wethAddress, account);
    const amount = ethers.parseEther(depositAmount);

    const tx = await wethToken.deposit({ value: amount });
    await tx.wait(1);

    console.log(`✓ Deposited ${ethers.formatEther(amount)} ETH`);

    const balance = await wethToken.balanceOf(signers[0].address);
    console.log(`✓ WETH Balance: ${ethers.formatEther(balance)} WETH`);

    return wethToken;
}

async function getAavePool(
    ethers: HardhatEthers,
    account: HardhatEthersSigner,
): Promise<{ pool: any; poolAddress: string }> {
    console.log('\n=== Getting Aave Pool ===');

    const poolProvider = await ethers.getContractAt(
        'PoolAddressesProvider',
        AaveV3Ethereum.POOL_ADDRESSES_PROVIDER,
        account,
    );

    const poolAddress = await poolProvider.getPool();
    const pool = await ethers.getContractAt('Pool', poolAddress, account);

    console.log(`✓ Pool Provider: ${AaveV3Ethereum.POOL_ADDRESSES_PROVIDER}`);
    console.log(`✓ Pool Address: ${poolAddress}`);

    return { pool, poolAddress };
}

async function approveWETH(
    ethers: HardhatEthers,
    wethToken: any,
    poolAddress: string,
    approveAmount: string,
): Promise<void> {
    console.log('\n=== Approving WETH for Pool ===');

    const approveTx = await wethToken.approve(poolAddress, ethers.parseEther(approveAmount));
    await approveTx.wait(1);
    console.log(`✓ Approved ${approveAmount} WETH to Pool`);
}

async function supplyCollateral(
    ethers: HardhatEthers,
    pool: any,
    wethToken: any,
    account: HardhatEthersSigner,
    supplyAmount: string,
): Promise<void> {
    console.log('\n=== Supplying Collateral ===');

    const supplyTx = await pool.supply(
        wethToken,
        ethers.parseEther(supplyAmount),
        account.address,
        0, // referral code
    );

    const supplyReceipt = await supplyTx.wait(1);
    console.log(`✓ Supplied ${supplyAmount} WETH as collateral`);
}

async function borrowFromAave(
    ethers: HardhatEthers,
    wethToken: any,
    pool: any,
    account: HardhatEthersSigner,
    borrowAmount: string,
    interestRateMode: number,
    referralCode: number,
): Promise<void> {
    console.log('\n=== Borrowing from Aave ===');

    try {
        const borrowTx = await pool.borrow(
            wethToken,
            ethers.parseEther(borrowAmount),
            interestRateMode, // variable interest rate mode
            referralCode, // referral code
            account.address,
        );

        await borrowTx.wait(1);
        console.log(`✓ Borrowed ${borrowAmount} WETH from Aave`);
    } catch (error) {
        console.error('✗ Borrow failed:');
        handleError(error);
        throw error;
    }
}

async function repayToAave(
    ethers: HardhatEthers,
    wethToken: any,
    pool: any,
    account: HardhatEthersSigner,
    repayAmount: string,
    interestRateMode: number,
): Promise<void> {
    console.log('\n=== Repaying to Aave ===');

    const repayTx = await pool.repay(
        wethToken,
        ethers.parseEther(repayAmount),
        interestRateMode, // variable interest rate mode
        account.address,
    );

    await repayTx.wait(1);
    console.log(`✓ Repaid ${repayAmount} WETH to Aave`);
}

async function printWETHBalance(
    ethers: HardhatEthers,
    wethToken: any,
    account: HardhatEthersSigner,
): Promise<void> {
    const balance = await wethToken.balanceOf(account.address);
    const formattedBalance = ethers.formatEther(balance);
    console.log(`📊 WETH Balance: ${formattedBalance} WETH`);
}

function formatedPrintUserData(ethers: HardhatEthers, userData: any, ethPrice: number): void {
    const totalCollateralUSD = parseFloat(ethers.formatUnits(userData.totalCollateralBase, 8));
    const totalDebtUSD = parseFloat(ethers.formatUnits(userData.totalDebtBase, 8));
    const availableBorrowsUSD = parseFloat(ethers.formatUnits(userData.availableBorrowsBase, 8));

    const totalCollateralETH = totalCollateralUSD / ethPrice;
    const totalDebtETH = totalDebtUSD / ethPrice;
    const availableBorrowsETH = availableBorrowsUSD / ethPrice;

    console.log(
        `  Total Collateral: $${totalCollateralUSD.toFixed(2)} USD (${totalCollateralETH.toFixed(4)} ETH)`,
    );
    console.log(`  Total Debt: $${totalDebtUSD.toFixed(2)} USD (${totalDebtETH.toFixed(4)} ETH)`);
    console.log(
        `  Available Borrows: $${availableBorrowsUSD.toFixed(2)} USD (${availableBorrowsETH.toFixed(4)} ETH)`,
    );
}

function handleError(error: unknown) {
    if (error instanceof Error) {
        console.error('  Message:', error.message);
    } else {
        console.error('  Unknown error:', error);
    }
}

main().catch((error) => {
    console.error('\n✗ Script failed:');
    handleError(error);
    process.exit(1);
});
