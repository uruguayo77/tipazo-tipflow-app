import { AuthTranslations } from "../../types";

export const auth: AuthTranslations = {
  signIn: {
    title: "Вход в систему",
    withGoogle: "Войти через Google",
    withEmail: "Войти через Email",
    noAccount: "Нет аккаунта?",
    createAccount: "Создать аккаунт",
  },
  signUp: {
    title: "Регистрация",
    withGoogle: "Зарегистрироваться через Google",
    withEmail: "Зарегистрироваться через Email",
    haveAccount: "Уже есть аккаунт?",
    signIn: "Войти",
  },
  form: {
    email: "Email",
    password: "Пароль",
    confirmPassword: "Подтвердите пароль",
    submit: "Подтвердить",
    forgotPassword: "Забыли пароль?",
  },
  errors: {
    invalidEmail: "Неверный формат email",
    passwordTooShort: "Пароль должен быть не менее 6 символов",
    passwordsDontMatch: "Пароли не совпадают",
    emailInUse: "Этот email уже используется",
    invalidCredentials: "Неверный email или пароль",
    userNotFound: "Пользователь не найден",
    weakPassword: "Слишком простой пароль",
    unknown: "Произошла неизвестная ошибка",
  },
  resetPassword: {
    title: "Сброс пароля",
    description: "Введите ваш email для получения инструкций по сбросу пароля",
    success: "Инструкции по сбросу пароля отправлены на ваш email",
    button: "Отправить инструкции",
  },
  verification: {
    emailSent: "Письмо с подтверждением отправлено на ваш email",
    checkEmail: "Пожалуйста, проверьте вашу почту",
    resend: "Отправить повторно",
  }
}; 