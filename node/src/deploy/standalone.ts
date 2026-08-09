import 'dotenv/config';
import path from 'node:path';
import * as api from '../api';
import { currentDir, UndeployedConfig } from '../config';
import { createLogger } from '../logger';
import { sendArbitraryUnshieldedToken } from '../test/utils/wallet-transfers';
import { type DeploymentRecord, writeDeploymentRecord } from './deployment-record';

// The docker stack is started detached by the deploy-standalone npm script
// (docker compose -f standalone.yml up -d --wait) and LEFT RUNNING after this
// script exits. Stop it with: pnpm standalone-down
// Note: test-undeployed reuses the same container names — run standalone-down first.
const GENESIS_MINT_WALLET_SEED = '0000000000000000000000000000000000000000000000000000000000000001';
const FUND_AMOUNT = BigInt(process.env.FUND_AMOUNT ?? '1000');

async function main(): Promise<void> {
  const logger = await createLogger(
    path.resolve(currentDir, '..', 'logs', 'deploy-standalone', `${new Date().toISOString()}.log`),
  );
  api.setLogger(logger);

  const config = new UndeployedConfig();
  const wallet = await api.buildWalletAndWaitForFunds(config, GENESIS_MINT_WALLET_SEED);
  try {
    const providers = await api.configureProviders(wallet, config);
    await api.waitForProofServer(config);

    const contract = await api.deploy(providers, { privateCounter: 0 });
    const contractAddress = contract.deployTxData.public.contractAddress;

    // Persist the address immediately — a later funding failure must not lose it.
    const record: DeploymentRecord = {
      network: 'undeployed',
      contractAddress,
      contractName: 'modular',
      deployedAt: new Date().toISOString(),
      endpoints: {
        node: config.node,
        indexer: config.indexer,
        indexerWS: config.indexerWS,
        proofServer: config.proofServer,
      },
    };
    let recordFile = await writeDeploymentRecord(record);

    const fundTo = process.env.MY_UNDEPLOYED_UNSHIELDED_ADDRESS;
    if (fundTo) {
      record.funding = { address: fundTo, amount: FUND_AMOUNT.toString() };
      try {
        record.funding.txHash = await sendArbitraryUnshieldedToken(wallet, fundTo, FUND_AMOUNT);
        logger.info(`Funded ${fundTo} with ${FUND_AMOUNT} tNight (tx ${record.funding.txHash})`);
      } catch (e) {
        record.funding.error = e instanceof Error ? e.message : String(e);
        logger.error(`Funding failed (non-fatal): ${record.funding.error}`);
      }
      recordFile = await writeDeploymentRecord(record);
    }

    console.log(`\nDeployed counter contract at: ${contractAddress}`);
    console.log(`Deployment record: ${recordFile}`);
    if (record.funding) {
      console.log(
        record.funding.txHash
          ? `Funded ${record.funding.address} with ${record.funding.amount} tNight`
          : `Funding FAILED: ${record.funding.error}`,
      );
    }
    console.log('The standalone stack keeps running. Stop it with: pnpm standalone-down\n');
  } finally {
    await api.closeWallet(wallet); // containers keep running
  }
}

main().catch((e) => {
  console.error('deploy-standalone failed:', e);
  process.exit(1);
});
