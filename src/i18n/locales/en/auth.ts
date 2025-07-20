import { TranslationModule } from '../../types';

export const authEn: TranslationModule = {
  // Main auth
  welcome: 'Welcome to Radar',
  signIn: 'Sign In',
  signUp: 'Sign Up',
  email: 'Email',
  password: 'Password',
  confirmPassword: 'Confirm Password',
  fullName: 'Full Name',
  phone: 'Phone',
  
  // Auth screens
  signInToAccount: 'Sign in to your account',
  createNewAccount: 'Create a new account',
  alreadyHaveAccount: 'Already have an account?',
  dontHaveAccount: "Don't have an account?",
  welcomeBack: 'Welcome back',
  createAccountTitle: 'Create an account',
  loginDescription: 'Enter your credentials to access your account',
  registerDescription: 'Enter your information to create a new account',
  
  // Social auth
  loginWithGoogle: 'Continue with Google',
  orContinueWith: 'Or continue with',
  
  // Form placeholders
  fullNamePlaceholder: 'Enter your full name',
  nickname: 'Nickname',
  nicknamePlaceholder: 'Enter your nickname',
  emailPlaceholder: 'Enter your email',
  passwordPlaceholder: 'Create a strong password',
  confirmPasswordPlaceholder: 'Confirm your password',
  
  // Auth actions
  forgotPassword: 'Forgot password?',
  loginButton: 'Sign In',
  registerButton: 'Create Account',
  noAccount: "Don't have an account?",
  hasAccount: 'Already have an account?',
  
  // Terms
  termsText: 'By clicking continue, you agree to our',
  termsOfService: 'Terms of Service',
  and: 'and',
  privacyPolicy: 'Privacy Policy',
  
  // Status messages
  accountCreated: 'Account Created',
  checkEmail: 'Please check your email to verify your account',
  loginSuccess: 'Successfully logged in!',
  
  // Password validation
  passwordMinLength: 'Password must be at least 8 characters',
  passwordUppercase: 'Password must contain an uppercase letter',
  passwordLowercase: 'Password must contain a lowercase letter',
  passwordNumber: 'Password must contain a number',
  passwordSpecial: 'Password must contain a special character',
  passwordsNotMatch: 'Passwords do not match',
}; 