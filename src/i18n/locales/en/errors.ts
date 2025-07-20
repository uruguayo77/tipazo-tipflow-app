import { TranslationModule } from '../../types';

export const errorsEn: TranslationModule = {
  // Generic errors
  error: 'Error',
  errorOccurred: 'An error occurred',
  tryAgain: 'Try again',
  somethingWentWrong: 'Something went wrong',
  
  // Network errors
  networkError: 'Network error',
  connectionLost: 'Connection lost',
  serverError: 'Server error',
  
  // Permission errors
  permissionDenied: 'Permission denied',
  locationPermissionDenied: 'Location permission denied',
  notificationPermissionDenied: 'Notification permission denied',
  
  // Validation errors
  fieldRequired: 'This field is required',
  invalidEmail: 'Invalid email address',
  invalidPassword: 'Invalid password',
  passwordTooShort: 'Password too short',
  
  // Specific feature errors
  errorSavingReport: 'Error saving report',
  errorLoadingData: 'Error loading data',
  errorUploadingPhoto: 'Error uploading photo',
  errorSendingMessage: 'Error sending message',
}; 