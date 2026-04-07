import SdkDocPage from '@/components/sdk-docs/sdk-doc-page';
import {
  SDK_NAME,
  PACKAGE_NAME,
  INSTALL_COMMAND,
  SETUP_EXAMPLE,
  PARSE_EXAMPLE,
  MATCH_EXAMPLE,
  GAPS_EXAMPLE,
  SCORE_EXAMPLE,
  ERROR_HANDLING_EXAMPLE,
  FILE_INPUT_EXAMPLE,
} from './constants';

export const metadata = {
  title: 'Go SDK - Parsume',
  description:
    'Official Go SDK for the Parsume resume analysis API. Parse, match, score, and analyze resumes with full type safety.',
};

export default function GoSdkPage() {
  return (
    <SdkDocPage
      sdkName={SDK_NAME}
      packageName={PACKAGE_NAME}
      installCommand={INSTALL_COMMAND}
      setupExample={SETUP_EXAMPLE}
      parseExample={PARSE_EXAMPLE}
      matchExample={MATCH_EXAMPLE}
      gapsExample={GAPS_EXAMPLE}
      scoreExample={SCORE_EXAMPLE}
      errorHandlingExample={ERROR_HANDLING_EXAMPLE}
      fileInputExample={FILE_INPUT_EXAMPLE}
    />
  );
}
