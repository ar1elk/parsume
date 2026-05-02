export type TabKey = 'curl' | 'node' | 'python' | 'response';

export interface TabDefinition {
  key: TabKey;
  label: string;
}
