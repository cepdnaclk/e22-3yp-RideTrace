import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  StatusBar as RNStatusBar,
} from 'react-native';
import { ShieldCheck, Mail, Lock, QrCode, Eye, EyeOff } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { UserRole } from '../types/ridetrace';

interface SignInScreenProps {
  onSignIn: (params: {
    email: string;
    password: string;
    role: UserRole;
    inviteCode?: string;
  }) => Promise<void>;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({ onSignIn }) => {
  const [role, setRole] = useState<UserRole>('RIDER');
  const [email, setEmail] = useState('danuja@gmail.com');
  const [password, setPassword] = useState('RideTrace@2026');
  const [inviteCode, setInviteCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    try {
      await onSignIn({
        email: email.trim().toLowerCase(),
        password,
        role,
        inviteCode: role === 'GUARDIAN' ? inviteCode.trim() : undefined,
      });
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandBlock}>
            <View style={styles.logoCircle}>
              <ShieldCheck size={32} color="#FFFFFF" strokeWidth={2.2} />
            </View>
            <Text style={styles.brandTitle}>
              Ride<Text style={{ color: Colors.primary }}>Trace</Text>
            </Text>
            <Text style={styles.brandSub}>Smart Motorcycle Safety &amp; Telemetry</Text>
          </View>

          <View style={[styles.card, CardShadow]}>
            {/* Role Segmented Control */}
            <View style={styles.segmentWrap}>
              <TouchableOpacity
                style={[styles.segmentBtn, role === 'RIDER' && styles.segmentBtnActive]}
                onPress={() => setRole('RIDER')}
                activeOpacity={0.8}
              >
                <Text style={[styles.segmentText, role === 'RIDER' && styles.segmentTextActive]}>
                  Rider (Owner)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.segmentBtn, role === 'GUARDIAN' && styles.segmentBtnActive]}
                onPress={() => setRole('GUARDIAN')}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.segmentText, role === 'GUARDIAN' && styles.segmentTextActive]}
                >
                  Guardian
                </Text>
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email Address</Text>
              <View style={styles.inputRow}>
                <Mail size={17} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="rider@example.com"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputRow}>
                <Lock size={17} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter password"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
                  {showPassword ? (
                    <EyeOff size={17} color={Colors.textMuted} />
                  ) : (
                    <Eye size={17} color={Colors.textMuted} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {role === 'GUARDIAN' && (
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Bike Invite Code or Serial (Optional)</Text>
                <View style={styles.inputRow}>
                  <QrCode size={17} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    value={inviteCode}
                    onChangeText={(t) => setInviteCode(t.toUpperCase())}
                    placeholder="e.g. RT-001 or RT-001-84K"
                    placeholderTextColor={Colors.textMuted}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {role === 'RIDER' ? 'Sign In as Rider' : 'Sign In as Guardian'}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => {
                setRole('GUARDIAN');
                if (!inviteCode) setInviteCode('RT-001');
              }}
              activeOpacity={0.8}
            >
              <QrCode size={17} color={Colors.textPrimary} />
              <Text style={styles.secondaryBtnText}>Join as Guardian via Invite Code</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footerNote}>
            Verified hardware modules link automatically to your registered email account.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingTop: Platform.OS === 'android' ? (RNStatusBar.currentHeight ?? 36) : 0,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 26,
  },
  logoCircle: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.6,
  },
  brandSub: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 4,
    fontWeight: '500',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 22,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: Colors.coralSoft,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    borderRadius: 12,
    padding: 11,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.coral,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: 14,
    height: 48,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  footerNote: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 16,
    lineHeight: 18,
  },
});
