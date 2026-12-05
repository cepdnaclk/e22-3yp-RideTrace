import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Share,
  Alert,
  StyleSheet,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Share2, UserPlus, UserX, LogOut, MessageSquareWarning } from 'lucide-react-native';
import { Colors, Radii, CardShadow } from '../theme/tokens';
import { BikeRecord, GuardianEntry, UserSession } from '../types/ridetrace';

interface ProfileGuardiansScreenProps {
  session: UserSession;
  bike: BikeRecord | null;
  guardians: GuardianEntry[];
  onAddGuardian: (g: { name: string; email: string; relation: string }) => Promise<void>;
  onRevokeGuardian: (guardianId: string) => Promise<void>;
  onSignOut: () => void;
}

export const ProfileGuardiansScreen: React.FC<ProfileGuardiansScreenProps> = ({
  session,
  bike,
  guardians,
  onAddGuardian,
  onRevokeGuardian,
  onSignOut,
}) => {
  const [smsFallback, setSmsFallback] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [gName, setGName] = useState('');
  const [gEmail, setGEmail] = useState('');
  const [gRelation, setGRelation] = useState('Family');

  const serial = bike?.device_serial || session.activeBikeSerial || 'RT-001';
  const inviteCode = bike?.invite_code || `RT-${serial.slice(-3)}-84K`;
  const qrValue = JSON.stringify({
    app: 'RideTrace',
    action: 'LINK_GUARDIAN',
    serial,
    inviteCode,
  });

  const handleShareInvite = async () => {
    await Share.share({
      message: `Join as a Guardian on RideTrace for ${bike?.device_name || serial}. Use Invite Code: ${inviteCode}`,
    });
  };

  const handleAdd = async () => {
    if (!gName.trim() || !gEmail.includes('@')) {
      Alert.alert('Invalid Details', 'Please enter a guardian name and valid email address.');
      return;
    }
    await onAddGuardian({ name: gName, email: gEmail, relation: gRelation });
    setGName('');
    setGEmail('');
    setShowAddForm(false);
  };

  const confirmRevoke = (g: GuardianEntry) => {
    Alert.alert(
      'Revoke Guardian Access',
      `Remove ${g.name} (${g.email}) from live location and crash alerts?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: () => onRevokeGuardian(g.id),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Guardians &amp; Privacy</Text>
      <Text style={styles.subtitle}>
        Control who can view live location and receive crash alerts for {serial}
      </Text>

      {/* QR Invite Card (Rider only) */}
      {session.role === 'RIDER' && (
        <View style={[styles.qrCard, CardShadow]}>
          <Text style={styles.qrHeading}>Invite a Guardian</Text>
          <Text style={styles.qrDesc}>
            Have your family member scan this QR code or enter the invite code in the RideTrace App.
          </Text>

          <View style={styles.qrBox}>
            <QRCode value={qrValue} size={156} color={Colors.textPrimary} backgroundColor="#FFFFFF" />
          </View>

          <View style={styles.codePill}>
            <Text style={styles.codeText}>{inviteCode}</Text>
          </View>

          <View style={styles.qrBtnRow}>
            <TouchableOpacity
              style={styles.shareBtn}
              onPress={handleShareInvite}
              activeOpacity={0.85}
            >
              <Share2 size={16} color="#FFFFFF" />
              <Text style={styles.shareBtnText}>Share Invite</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setShowAddForm((v) => !v)}
              activeOpacity={0.8}
            >
              <UserPlus size={16} color={Colors.primary} />
              <Text style={styles.addBtnText}>Add by Email</Text>
            </TouchableOpacity>
          </View>

          {showAddForm && (
            <View style={styles.addForm}>
              <TextInput
                style={styles.input}
                placeholder="Guardian Name (e.g. Amma)"
                placeholderTextColor={Colors.textMuted}
                value={gName}
                onChangeText={setGName}
              />
              <TextInput
                style={styles.input}
                placeholder="Guardian Email"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={gEmail}
                onChangeText={setGEmail}
              />
              <TextInput
                style={styles.input}
                placeholder="Relationship (e.g. Mother, Brother)"
                placeholderTextColor={Colors.textMuted}
                value={gRelation}
                onChangeText={setGRelation}
              />
              <TouchableOpacity style={styles.saveGuardianBtn} onPress={handleAdd}>
                <Text style={styles.saveGuardianBtnText}>Save &amp; Grant Access</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Linked Guardians List */}
      <Text style={styles.sectionTitle}>Linked Guardians ({guardians.length})</Text>
      {guardians.length === 0 ? (
        <View style={[styles.emptyCard, CardShadow]}>
          <Text style={styles.emptyText}>No guardians linked yet.</Text>
        </View>
      ) : (
        guardians.map((g) => (
          <View key={g.id} style={[styles.guardianCard, CardShadow]}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{g.name.slice(0, 1).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.gName}>{g.name}</Text>
              <Text style={styles.gEmail}>{g.email}</Text>
              <Text style={styles.gRelation}>{g.relation} • Active</Text>
            </View>
            {session.role === 'RIDER' && (
              <TouchableOpacity
                style={styles.revokeBtn}
                onPress={() => confirmRevoke(g)}
                activeOpacity={0.75}
              >
                <UserX size={15} color={Colors.coral} />
                <Text style={styles.revokeText}>Revoke</Text>
              </TouchableOpacity>
            )}
          </View>
        ))
      )}

      {/* SMS Fallback Card */}
      <View style={[styles.smsCard, CardShadow]}>
        <View style={styles.smsLeft}>
          <View style={styles.smsIcon}>
            <MessageSquareWarning size={17} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.smsTitle}>SMS Crash Fallback</Text>
            <Text style={styles.smsSub}>
              Emergency contact: {bike?.emergency_mobile || '0771234567'}
            </Text>
          </View>
        </View>
        <Switch
          value={smsFallback}
          onValueChange={setSmsFallback}
          trackColor={{ false: Colors.borderStrong, true: Colors.primary }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.signOutBtn} onPress={onSignOut} activeOpacity={0.8}>
        <LogOut size={16} color={Colors.coral} />
        <Text style={styles.signOutText}>Sign Out ({session.email})</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 3,
    marginBottom: 18,
  },
  qrCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 20,
    alignItems: 'center',
    marginBottom: 22,
  },
  qrHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  qrDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
    lineHeight: 17,
  },
  qrBox: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 14,
  },
  codePill: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.pill,
    paddingHorizontal: 18,
    paddingVertical: 7,
    marginBottom: 16,
  },
  codeText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 1.5,
  },
  qrBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.primary,
    borderRadius: 13,
    paddingVertical: 12,
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  addBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    borderRadius: 13,
    paddingVertical: 12,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  addForm: {
    width: '100%',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: 10,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    height: 44,
    fontSize: 13,
    color: Colors.textPrimary,
  },
  saveGuardianBtn: {
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveGuardianBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 10,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  guardianCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  gName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  gEmail: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  gRelation: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.emerald,
    marginTop: 2,
  },
  revokeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.coralSoft,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  revokeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.coral,
  },
  smsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    marginTop: 8,
    marginBottom: 16,
  },
  smsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  smsIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  smsSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.coralBorder,
    borderRadius: Radii.md,
    paddingVertical: 14,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.coral,
  },
});
