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
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

const SUPPORTS_LIQUID_GLASS = typeof isLiquidGlassAvailable === 'function' && isLiquidGlassAvailable();

function GlassSurface({ children, style, glassStyle = 'regular', interactive = false, tintColor }) {
  if (SUPPORTS_LIQUID_GLASS) {
    return (
      <GlassView
        glassEffectStyle={glassStyle}
        isInteractive={interactive}
        tintColor={tintColor}
        style={style}
      >
        {children}
      </GlassView>
    );
  }
  return <View style={style}>{children}</View>;
}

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
      <StatusBar barStyle="light-content" backgroundColor="#070a18" />
      <View pointerEvents="none" style={styles.orbTop} />
      <View pointerEvents="none" style={styles.orbBottom} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <GlassSurface style={styles.brandRow} glassStyle="regular">
          <View style={styles.brandMark}>
            <Text style={styles.brandMarkText}>{'</>'}</Text>
          </View>
          <Text style={styles.brandName}>Start<Text style={styles.brandDot}>.</Text>dev</Text>
        </GlassSurface>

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

        <GlassSurface style={styles.card} glassStyle="regular">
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
        </GlassSurface>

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
        placeholderTextColor="#7f88a8"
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
        styles.primaryButtonWrap,
        pressed && !loading ? styles.primaryButtonPressed : null,
        loading ? styles.primaryButtonDisabled : null,
      ]}
    >
      <GlassSurface
        style={styles.primaryButton}
        glassStyle="regular"
        interactive
        tintColor="rgba(81, 64, 120, 0.78)"
      >
        {loading ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Text style={styles.primaryButtonText}>{title}</Text>
        )}
      </GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#070a18',
  },
  orbTop: {
    position: 'absolute',
    top: -70,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(124, 58, 237, 0.34)',
  },
  orbBottom: {
    position: 'absolute',
    bottom: -80,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(56, 189, 248, 0.24)',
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
    marginBottom: 28,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: 'rgba(22, 27, 56, 0.62)',
    gap: 10,
  },
  brandMark: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#7c3aed',
  },
  brandMarkText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  brandName: {
    color: '#f8fafc',
    fontSize: 23,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  brandDot: {
    color: '#38bdf8',
  },
  header: {
    marginBottom: 22,
  },
  eyebrow: {
    marginBottom: 9,
    color: '#a78bfa',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    color: '#f8fafc',
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    marginTop: 9,
    color: '#94a3b8',
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 24,
    backgroundColor: 'rgba(17, 22, 46, 0.68)',
    overflow: 'hidden',
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.24,
    shadowRadius: 22,
    elevation: 5,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 7,
    color: '#cbd5e1',
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: '#f8fafc',
    fontSize: 15,
  },
  primaryButtonWrap: {
    marginTop: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryButton: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.32)',
    backgroundColor: 'rgba(124, 58, 237, 0.88)',
  },
  primaryButtonPressed: {
    opacity: 0.88,
  },
  primaryButtonDisabled: {
    opacity: 0.65,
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
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  secondaryButtonText: {
    color: '#c4b5fd',
    fontSize: 14,
    fontWeight: '700',
  },
  textButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  textButtonText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  errorMessage: {
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.4)',
    backgroundColor: 'rgba(239, 68, 68, 0.16)',
    color: '#fca5a5',
    fontSize: 13,
    lineHeight: 19,
  },
  notice: {
    marginBottom: 15,
    color: '#86efac',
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
    backgroundColor: 'rgba(34, 197, 94, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.4)',
  },
  successBadgeText: {
    color: '#4ade80',
    fontSize: 30,
    fontWeight: '800',
  },
  successText: {
    marginBottom: 18,
    color: '#cbd5e1',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  footer: {
    marginTop: 25,
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
  },
});
