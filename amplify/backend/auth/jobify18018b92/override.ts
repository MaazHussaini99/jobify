import { AmplifyAuthCognitoStackTemplate, AmplifyProjectInfo } from '@aws-amplify/cli-extensibility-helper';

export function override(resources: AmplifyAuthCognitoStackTemplate, amplifyProjectInfo: AmplifyProjectInfo) {
  // Make Cognito answer "user not found" the same way as "wrong password", and
  // let forgot-password / resend-code succeed silently for unknown emails.
  // Without this, the auth API itself tells callers which emails are
  // registered, regardless of what the UI shows (QA P0-4 / S01).
  resources.userPoolClient.preventUserExistenceErrors = 'ENABLED';
  if (resources.userPoolClientWeb) {
    resources.userPoolClientWeb.preventUserExistenceErrors = 'ENABLED';
  }
}
