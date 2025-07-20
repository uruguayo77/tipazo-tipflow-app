import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { OptimizedInput as Input } from '@/components/ui/optimized-input';
import { Label } from "@/components/ui/label"
import { toast } from "@/hooks/use-toast"
import { Eye, EyeOff } from "lucide-react"
import { supabase } from '../integrations/supabase/client'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useLanguage } from '../contexts/LanguageContext'
import LanguageToggle from './LanguageToggle'
import TermsOfServiceDialog from './TermsOfServiceDialog'
import EnhancedPrivacyPolicyDialog from './EnhancedPrivacyPolicyDialog'
import { cn } from "@/lib/utils";
import { ErrorLogger } from '@/utils/errorLogger';

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const navigate = useNavigate()
  const { login } = useAuth()
  const { t } = useLanguage()
  
  const [isLogin, setIsLogin] = React.useState(true)
  const [loading, setLoading] = React.useState(false)
  const [showPassword, setShowPassword] = React.useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false)
  const [passwordErrors, setPasswordErrors] = React.useState<string[]>([])
  const [openTerms, setOpenTerms] = React.useState(false)
  const [openPrivacy, setOpenPrivacy] = React.useState(false)

  // --- ОПТИМИЗАЦИЯ ВВОДА ---
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [fullName, setFullName] = React.useState('');
  const [nickname, setNickname] = React.useState('');
  
  const [inputEmail, setInputEmail] = React.useState('');
  const [inputPassword, setInputPassword] = React.useState('');
  const [inputConfirmPassword, setInputConfirmPassword] = React.useState('');
  const [inputFullName, setInputFullName] = React.useState('');
  const [inputNickname, setInputNickname] = React.useState('');

  React.useEffect(() => { const handler = setTimeout(() => setEmail(inputEmail), 300); return () => clearTimeout(handler); }, [inputEmail]);
  React.useEffect(() => { const handler = setTimeout(() => handlePasswordChange(inputPassword), 300); return () => clearTimeout(handler); }, [inputPassword]);
  React.useEffect(() => { const handler = setTimeout(() => setConfirmPassword(inputConfirmPassword), 300); return () => clearTimeout(handler); }, [inputConfirmPassword]);
  React.useEffect(() => { const handler = setTimeout(() => setFullName(inputFullName), 300); return () => clearTimeout(handler); }, [inputFullName]);
  React.useEffect(() => { const handler = setTimeout(() => setNickname(inputNickname), 300); return () => clearTimeout(handler); }, [inputNickname]);
  // --- КОНЕЦ ОПТИМИЗАЦИИ ВВОДА ---
  
  // Валидация пароля
  const validatePassword = (password: string) => {
    const errors: string[] = [];
    
    if (password.length < 8) {
      errors.push(t('passwordMinLength'));
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push(t('passwordUppercase'));
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push(t('passwordLowercase'));
    }
    
    if (!/[0-9]/.test(password)) {
      errors.push(t('passwordNumber'));
    }
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push(t('passwordSpecial'));
    }
    
    return errors;
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (!isLogin) {
      setPasswordErrors(validatePassword(value));
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        console.log('🔍 Attempting login with:', { email });
        
        // Дополнительная проверка перед запросом
        if (!email || !password) {
          throw new Error('Email and password are required');
        }

        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        console.log('📊 Login result:', { data, error });

        if (error) {
          console.error('❌ Login error:', error);
          await ErrorLogger.logError(new Error(`Login failed: ${error.message}`), 'LoginForm.handleAuth');
          
          let errorMessage = error.message;
          
          // Переводим распространенные ошибки
          if (error.message?.includes('Invalid login credentials')) {
            errorMessage = t('invalidCredentials') || 'Неверный email или пароль';
          } else if (error.message?.includes('Email not confirmed')) {
            errorMessage = t('emailNotConfirmed') || 'Подтвердите email';
          } else if (error.message?.includes('Too many requests')) {
            errorMessage = t('tooManyRequests') || 'Слишком много попыток. Попробуйте позже';
          }
          
          toast({
            title: t('errorTitle'),
            description: `${errorMessage} (Code: ${error.status || 'unknown'})`,
            variant: 'destructive',
          });
        } else {
          console.log('✅ Login successful:', data);
          toast({
            title: t('welcome'),
            description: t('loginSuccess'),
          });
        }
      } else {
        // Валидация для регистрации
        const errors = validatePassword(password);
        if (errors.length > 0) {
          toast({
            title: t('validationError'),
            description: errors.join('. '),
            variant: 'destructive',
          });
          return;
        }

        if (password !== confirmPassword) {
          toast({
            title: t('validationError'),
            description: t('passwordsNotMatch'),
            variant: 'destructive',
          });
          return;
        }

        if (!fullName.trim()) {
          toast({
            title: t('validationError'),
            description: t('fillAllFields'),
            variant: 'destructive',
          });
          return;
        }

        if (!nickname.trim()) {
          toast({
            title: t('validationError'),
            description: t('fillAllFields'),
            variant: 'destructive',
          });
          return;
        }

        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/`,
            data: {
              full_name: fullName,
              nickname: nickname,
            }
          },
        });

        if (error) {
          toast({
            title: t('errorTitle'),
            description: error.message,
            variant: 'destructive',
          });
        } else {
          toast({
            title: t('accountCreated'),
            description: t('checkEmail'),
          });
        }
      }
    } catch (error) {
      console.error('❌ Auth error:', error);
      await ErrorLogger.logError(error as Error, 'LoginForm.handleAuth.catch');
      
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      toast({
        title: t('errorTitle'),
        description: `${t('connectionError')}: ${errorMessage}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`,
        },
      });

      if (error) {
        toast({
          title: t('errorTitle'),
          description: error.message,
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: t('errorTitle'),
        description: t('connectionError'),
        variant: 'destructive',
      });
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="relative">
        {/* Языковой переключатель в правом верхнем углу формы */}
        <div className="absolute top-2 right-2 z-10">
          <LanguageToggle />
        </div>
        <CardHeader className="text-center">
          <div className="flex justify-center mb-6">
            <img src="https://i.ibb.co/Cs02JMtj/A-20250622-231910-0000.png" alt="Logo" className="w-24 h-auto" />
          </div>
          <CardTitle className="text-xl">
            {isLogin ? t('welcomeBack') : t('createAccountTitle')}
          </CardTitle>
          <CardDescription>
            {isLogin ? t('loginDescription') : t('registerDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuth}>
            <div className="grid gap-6">
              <div className="flex flex-col gap-4">
                <Button 
                  onClick={handleGoogleAuth}
                  variant="outline" 
                  className="w-full"
                  disabled={loading}
                  type="button"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-5 h-5 mr-2">
                    <path
                      d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                      fill="currentColor"
                    />
                  </svg>
                  {t('loginWithGoogle')}
                </Button>
              </div>
              <div className="after:border-border relative text-center text-sm after:absolute after:inset-0 after:top-1/2 after:z-0 after:flex after:items-center after:border-t">
                <span className="bg-card text-muted-foreground relative z-10 px-2">
                  {t('orContinueWith')}
                </span>
              </div>
              <div className="grid gap-6">
                {!isLogin && (
                  <>
                    <div className="grid gap-3">
                      <Label htmlFor="fullName">{t('fullName')}</Label>
                      <Input
                        id="fullName"
                        type="text"
                        placeholder={t('fullNamePlaceholder')}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required={!isLogin}
                      />
                    </div>
                    <div className="grid gap-3">
                      <Label htmlFor="nickname">{t('nickname')}</Label>
                      <Input
                        id="nickname"
                        type="text"
                        placeholder={t('nicknamePlaceholder')}
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        required={!isLogin}
                      />
                    </div>
                  </>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="email">{t('email')}</Label>
                  <Input
                    id="email"
                    placeholder="name@example.com"
                    type="email"
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect="off"
                    value={inputEmail}
                    onChange={(e) => setInputEmail(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center">
                    <Label htmlFor="password">{t('password')}</Label>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={inputPassword}
                      onChange={(e) => setInputPassword(e.target.value)}
                      disabled={loading}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                {!isLogin && (
                  <>
                    <div className="grid gap-2">
                       <Label htmlFor="confirmPassword">{t('confirmPassword')}</Label>
                      <div className="relative">
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={inputConfirmPassword}
                          onChange={(e) => setInputConfirmPassword(e.target.value)}
                          disabled={loading}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                    {passwordErrors.length > 0 && (
                      <div className="text-destructive text-sm">
                        <ul>
                          {passwordErrors.map((error, index) => (
                            <li key={index}>{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? t('loading') : (isLogin ? t('loginButton') : t('registerButton'))}
                </Button>
              </div>
              <div className="text-center text-sm">
                <span className="text-muted-foreground">
                  {isLogin ? t('noAccount') : t('hasAccount')}
                </span>
                <button
                  onClick={() => setIsLogin(!isLogin)}
                  className="underline underline-offset-4 ml-1"
                  disabled={loading}
                  type="button"
                >
                  {isLogin ? t('signUp') : t('signIn')}
                </button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
      <div className="text-muted-foreground text-center text-xs text-balance">
        {t('termsText')} {" "}
        <button className="underline underline-offset-4" type="button" onClick={() => setOpenTerms(true)}>
          {t('termsOfService')}
        </button>{" "}
        {t('and')} {" "}
        <button className="underline underline-offset-4" type="button" onClick={() => setOpenPrivacy(true)}>
          {t('privacyPolicy')}
        </button>.
      </div>
      
      <TermsOfServiceDialog 
        open={openTerms} 
        onOpenChange={setOpenTerms} 
      />
      <EnhancedPrivacyPolicyDialog 
        open={openPrivacy} 
        onOpenChange={setOpenPrivacy} 
      />
    </div>
  );
}
