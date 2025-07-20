import { AuthTranslations } from "../../types";

export const auth: AuthTranslations = {
  signIn: {
    title: "Iniciar sesión",
    withGoogle: "Iniciar sesión con Google",
    withEmail: "Iniciar sesión con Email",
    noAccount: "¿No tienes cuenta?",
    createAccount: "Crear cuenta",
  },
  signUp: {
    title: "Registrarse",
    withGoogle: "Registrarse con Google",
    withEmail: "Registrarse con Email",
    haveAccount: "¿Ya tienes cuenta?",
    signIn: "Iniciar sesión",
  },
  form: {
    email: "Email",
    password: "Contraseña",
    confirmPassword: "Confirmar contraseña",
    submit: "Enviar",
    forgotPassword: "¿Olvidaste tu contraseña?",
    username: "Usuario",
    usernamePlaceholder: "Ingresa su usuario",
  },
  errors: {
    invalidEmail: "Email inválido",
    passwordTooShort: "La contraseña debe tener al menos 6 caracteres",
    passwordsDontMatch: "Las contraseñas no coinciden",
    emailInUse: "Este email ya está en uso",
    invalidCredentials: "Email o contraseña incorrectos",
    userNotFound: "Usuario no encontrado",
    weakPassword: "Contraseña demasiado débil",
    unknown: "Ha ocurrido un error desconocido",
  },
  resetPassword: {
    title: "Restablecer contraseña",
    description: "Ingresa tu email para recibir instrucciones",
    success: "Se han enviado las instrucciones a tu email",
    button: "Enviar instrucciones",
  },
  verification: {
    emailSent: "Se ha enviado un email de verificación",
    checkEmail: "Por favor, revisa tu email",
    resend: "Reenviar",
  }
}; 