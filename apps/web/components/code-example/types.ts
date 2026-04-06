export type TabKey = 'curl' | 'node' | 'python' | 'go' | 'response';

export interface TabDefinition {
  key: TabKey;
  label: string;
}
