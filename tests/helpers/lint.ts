import { ESLint, type Linter } from 'eslint';

export interface ILintedMessage {
  ruleId: string | null;
  severity: number;
  message: string;
}

export async function lintText(
  config: Linter.Config[],
  code: string,
  filePath: string,
  cwd?: string,
): Promise<ILintedMessage[]> {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: config,
    ...(cwd ? { cwd } : {}),
  });
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map(({ ruleId, severity, message }) => ({ ruleId, severity, message }));
}

export function ruleIds(messages: ILintedMessage[]): (string | null)[] {
  return messages.map((message) => message.ruleId);
}
