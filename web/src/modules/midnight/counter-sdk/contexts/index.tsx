import { DeployedProvider } from './counter-deployment';
import { Provider } from './counter-providers';
import { Logger } from 'pino';
import { ContractAddress } from '@midnight-ntwrk/compact-runtime';

export * from './counter-providers';
export * from './counter-deployment';
export * from './counter-deployment-class';

interface AppProviderProps {
  children: React.ReactNode;
  logger: Logger;
  contractAddress: ContractAddress;
}

export const CounterAppProvider = ({ children, logger, contractAddress }: AppProviderProps) => {
  return (
    <Provider logger={logger}>
      <DeployedProvider logger={logger} contractAddress={contractAddress}>
        {children}
      </DeployedProvider>
    </Provider>
  );
};
