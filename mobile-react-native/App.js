import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/+$/, '');

async function postJson(path, payload) {
  if (!API_BASE_URL) {
    throw new Error('Configure EXPO_PUBLIC_API_URL com o endereço do servidor Start.dev.');
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Não foi possível conectar ao servidor. Verifique a URL e sua conexão.');
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`O servidor respondeu de forma inesperada (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(result.error || `Não foi possível concluir a solicitação (HTTP ${response.status}).`);
  }
  return result;
}

export default function App() {
  const [stage, setStage] = useState('register');
  const [form, setForm] = useState({
    nome: '',
    email: '',
    senha: '',
    confirmar_senha: '',
  });
  const [codigo, setCodigo] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function sendRegistrationCode() {
    setErrorMessage('');
    setNotice('');
    setLoading(true);
    try {
      const result = await postJson('/api/cadastro', form);
      setForm((current) => ({ ...current, email: result.email }));
      setCodigo('');
      setStage('verify');
      setNotice('Enviamos um novo código para seu e-mail.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível enviar o código.');
    } finally {
      setLoading(false);
    }
  }

  async function submitRegistration() {
    if (form.nome.trim().length < 2) {
      setErrorMessage('Informe seu nome completo.');
      return;
    }
    if (form.senha.length < 8) {
      setErrorMessage('A senha deve ter pelo menos 8 caracteres.');
      return;
    }
    if (form.senha !== form.confirmar_senha) {
      setErrorMessage('As senhas não coincidem.');
      return;
    }
    await sendRegistrationCode();
  }

  async function confirmEmail() {
    setErrorMessage('');
    setNotice('');
    if (!/^[0-9]{6}$/.test(codigo)) {
      setErrorMessage('Digite o código de seis números enviado ao seu e-mail.');
      return;
    }

    setLoading(true);
    try {
      const result = await postJson('/api/verificar-email', {
        email: form.email,
        codigo,
      });
      setNotice(result.message);
      setStage('success');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível confirmar o e-mail.');
    } finally {
      setLoading(false);
    }
  }

  function startOver() {
    setStage('register');
    setCodigo('');
    setErrorMessage('');
    setNotice('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#f5f2fb" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>{'</>'}</Text>
          </View>
          <Text style={styles.brandName}>Start<Text style={styles.brandDot}>.</Text>dev</Text>
        </View>

        <View style={styles.header}>
          <Text style={styles.eyebrow}>
            {stage === 'verify' ? 'CONFIRMAÇÃO DE E-MAIL' : 'SUA JORNADA COMEÇA AQUI'}
          </Text>
          <Text style={styles.title}>
            {stage === 'verify'
              ? 'Confirme seu e-mail'
              : stage === 'success'
                ? 'Cadastro confirmado!'
                : 'Criar conta'}
          </Text>
          <Text style={styles.subtitle}>
            {stage === 'verify'
              ? `Enviamos um código para ${form.email}. Ele é válido por 15 minutos.`
              : stage === 'success'
                ? 'Seu e-mail foi confirmado e sua conta Start.dev está pronta.'
                : 'Crie sua conta e enviaremos um código para confirmar seu e-mail.'}
          </Text>
        </View>

        <View style={styles.card}>
          {errorMessage ? (
            <Text accessibilityRole="alert" style={styles.errorMessage}>{errorMessage}</Text>
          ) : null}
          {notice && stage !== 'success' ? <Text style={styles.notice}>{notice}</Text> : null}

          {stage === 'register' ? (
            <>
              <FormField
                label="Nome completo"
                value={form.nome}
                onChangeText={(value) => updateField('nome', value)}
                placeholder="Seu nome"
                autoComplete="name"
                returnKeyType="next"
              />
              <FormField
                label="E-mail"
                value={form.email}
                onChangeText={(value) => updateField('email', value)}
                placeholder="seu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
              />
              <FormField
                label="Senha (mínimo 8 caracteres)"
                value={form.senha}
                onChangeText={(value) => updateField('senha', value)}
                placeholder="Crie uma senha"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="next"
              />
              <FormField
                label="Confirmar senha"
                value={form.confirmar_senha}
                onChangeText={(value) => updateField('confirmar_senha', value)}
                placeholder="Repita sua senha"
                secureTextEntry
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={submitRegistration}
              />
              <ActionButton
                title="Enviar código"
                loading={loading}
                onPress={submitRegistration}
              />
            </>
          ) : null}

          {stage === 'verify' ? (
            <>
              <FormField
                label="Código de confirmação"
                value={codigo}
                onChangeText={(value) => setCodigo(value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="000000"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                maxLength={6}
              />
              <ActionButton
                title="Confirmar e criar conta"
                loading={loading}
                onPress={confirmEmail}
              />
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={sendRegistrationCode}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Reenviar código</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={loading}
                onPress={startOver}
                style={styles.textButton}
              >
                <Text style={styles.textButtonText}>Voltar ao cadastro</Text>
              </Pressable>
            </>
          ) : null}

          {stage === 'success' ? (
            <>
              <View style={styles.successBadge}>
                <Text style={styles.successBadgeText}>✓</Text>
              </View>
              <Text style={styles.successText}>{notice}</Text>
              <ActionButton title="Fazer outro cadastro" onPress={startOver} />
            </>
          ) : null}
        </View>

        <Text style={styles.footer}>Start.dev · Aprenda um pouquinho todo dia</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function FormField({ label, ...inputProps }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        placeholderTextColor="#a19aac"
        style={styles.input}
        autoCorrect={false}
      />
    </View>
  );
}

function ActionButton({ title, loading = false, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        pressed && !loading ? styles.primaryButtonPressed : null,
        loading ? styles.primaryButtonDisabled : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : (
        <Text style={styles.primaryButtonText}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f2fb',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 44,
    paddingBottom: 30,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 34,
    gap: 10,
  },
  brandMark: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: '#514078',
  },
  brandMarkText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  brandName: {
    color: '#30283d',
    fontSize: 25,
    fontWeight: '800',
    letterSpacing: -1,
  },
  brandDot: {
    color: '#8bbf4c',
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    marginBottom: 9,
    color: '#776495',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  title: {
    color: '#292536',
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 9,
    color: '#777181',
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    padding: 21,
    borderWidth: 1,
    borderColor: '#e8e2f0',
    borderRadius: 20,
    backgroundColor: '#fffefa',
    shadowColor: '#30283d',
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.07,
    shadowRadius: 18,
    elevation: 3,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: '#494255',
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#e4dfeb',
    borderRadius: 11,
    backgroundColor: '#ffffff',
    color: '#292536',
    fontSize: 15,
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    borderRadius: 12,
    backgroundColor: '#514078',
  },
  primaryButtonPressed: {
    backgroundColor: '#40315f',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#655187',
    fontSize: 14,
    fontWeight: '700',
  },
  textButton: {
    alignItems: 'center',
    paddingVertical: 9,
  },
  textButtonText: {
    color: '#777181',
    fontSize: 13,
  },
  errorMessage: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#fff0ed',
    color: '#a33f31',
    fontSize: 13,
    lineHeight: 19,
  },
  notice: {
    marginBottom: 15,
    color: '#597b3d',
    fontSize: 13,
    lineHeight: 19,
  },
  successBadge: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 15,
    borderRadius: 28,
    backgroundColor: '#eaf4df',
  },
  successBadgeText: {
    color: '#52773a',
    fontSize: 30,
    fontWeight: '800',
  },
  successText: {
    marginBottom: 18,
    color: '#625d6b',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  footer: {
    marginTop: 25,
    color: '#9993a4',
    fontSize: 12,
    textAlign: 'center',
  },
});
