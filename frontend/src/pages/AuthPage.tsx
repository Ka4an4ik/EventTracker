import { Alert, Button, Form, Input, Segmented } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Role, User } from '../models/eventTracker';
import { authApi, errorMessage } from '../services/api';

interface AuthFields {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

interface AuthPageProps {
  registering: boolean;
  onSignIn: (user: User) => void;
}

export default function AuthPage({ registering, onSignIn }: AuthPageProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(values: AuthFields) {
    setPending(true);
    setError('');
    try {
      const email = values.email.trim();
      if (registering) {
        await authApi.register({ ...values, email, fullName: values.fullName.trim() });
      }
      onSignIn(await authApi.login(email, values.password));
    } catch (reason) {
      setError(errorMessage(reason, registering ? 'Не удалось создать аккаунт. Попробуйте ещё раз.' : 'Проверьте почту и пароль или повторите попытку.'));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="auth-page">
      <h1>{registering ? 'Создать аккаунт' : 'Вход в EventTracker'}</h1>
      {error && <Alert type="error" showIcon message={error} />}
      <Form<AuthFields> layout="vertical" requiredMark={false} onFinish={submit} initialValues={{ role: 'VISITOR' }}>
        {registering && (
          <>
            <Form.Item<AuthFields> name="role" label="Роль">
              <Segmented<Role> block options={[{ label: 'Посетитель', value: 'VISITOR' }, { label: 'Организатор', value: 'ORGANIZER' }]} />
            </Form.Item>
            <Form.Item<AuthFields> name="fullName" label="Имя и фамилия" rules={[{ required: true, whitespace: true, message: 'Введите имя и фамилию' }]}>
              <Input maxLength={120} autoComplete="name" />
            </Form.Item>
          </>
        )}
        <Form.Item<AuthFields> name="email" label="Электронная почта" rules={[{ required: true, type: 'email', message: 'Введите корректный адрес' }]}>
          <Input maxLength={254} autoComplete="email" inputMode="email" />
        </Form.Item>
        <Form.Item<AuthFields> name="password" label="Пароль" rules={[{ required: true, min: registering ? 8 : 1, message: registering ? 'Введите не менее 8 символов' : 'Введите пароль' }]}>
          <Input.Password autoComplete={registering ? 'new-password' : 'current-password'} maxLength={72} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={pending} block>{registering ? 'Зарегистрироваться' : 'Войти в аккаунт'}</Button>
      </Form>
      <p className="auth-switch">
        {registering ? 'Уже есть аккаунт? ' : 'Впервые в EventTracker? '}
        <Link to={registering ? '/login' : '/register'}>{registering ? 'Войти' : 'Зарегистрироваться'}</Link>
      </p>
    </section>
  );
}
