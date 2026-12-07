/**
 * Mobile UI components following the Yatrik style guide.
 *
 * Adapted from web/src/components/ui.tsx for React Native.
 * Uses the same color tokens and design patterns.
 */

import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal as RNModal, ActivityIndicator, Image, Pressable, TextInput } from 'react-native'
import { Ionicons, MaterialIcons, FontAwesome5 } from '@expo/vector-icons'
import { clsx } from 'clsx'
import { MoneyInput } from './form'
import {
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  Tone,
  TONE_COLORS,
  VEHICLE_STATUS_TONE,
  TRIP_STATUS_TONE,
  DRIVER_STATUS_TONE,
  WORK_ORDER_STATUS_TONE,
  SCHEDULE_STATUS_TONE,
  REMINDER_STATUS_TONE,
  USER_ROLE_TONE,
  USER_STATUS_TONE,
  ORG_STATUS_TONE,
  DOC_STATUS_TONE,
} from './tokens'

export function Badge({ tone = 'neutral', children, style }: { tone?: Tone; children: React.ReactNode; style?: any }) {
  const colors = TONE_COLORS[tone]
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text style={[styles.badgeText, { color: colors.text }]}>{children}</Text>
    </View>
  )
}

// Loading state
export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={Colors.brand600} />
      <Text style={[styles.loadingText, { marginTop: Spacing.sm }]}>{label}</Text>
    </View>
  )
}

// Empty state
export function EmptyState({ title, description, action, icon }: { title: string; description?: string; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        {icon || <Ionicons name="archive-outline" size={28} color={Colors.ink400} />}
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {description && <Text style={styles.emptyDescription}>{description}</Text>}
      {action}
    </View>
  )
}

// Error state
export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorContainer}>
      <View style={styles.errorContent}>
        <Ionicons name="alert-circle-outline" size={24} color={Colors.danger} />
        <Text style={styles.errorText}>{message}</Text>
      </View>
      {onRetry && (
        <TouchableOpacity style={styles.errorRetry} onPress={onRetry}>
          <Text style={styles.errorRetryText}>Try again</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}

// Page header
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderContent}>
        <Text style={styles.pageHeaderTitle}>{title}</Text>
        {description && <Text style={styles.pageHeaderDescription}>{description}</Text>}
      </View>
      {actions && <View style={styles.pageHeaderActions}>{actions}</View>}
    </View>
  )
}

// Section title
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionTitleText}>{children}</Text>
      {action}
    </View>
  )
}

// Stat tile - the dashboard's basic unit
export function StatTile({ label: text, value, sub, tone = 'neutral', icon }: { label: string; value: React.ReactNode; sub?: React.ReactNode; tone?: Tone; icon?: React.ReactNode }) {
  const accentColors: Record<Tone, string> = {
    neutral: Colors.ink900,
    success: Colors.success,
    warning: Colors.warning,
    danger: Colors.danger,
    info: Colors.brand600,
  }

  return (
    <View style={styles.statTile}>
      <View style={styles.statTileHeader}>
        <Text style={styles.statTileLabel}>{text}</Text>
        {icon && <View style={[styles.statTileIcon, { backgroundColor: accentColors[tone] + '20' }]}>{icon}</View>}
      </View>
      <Text style={[styles.statTileValue, { color: accentColors[tone] }]}>{value}</Text>
      {sub && <Text style={styles.statTileSub}>{sub}</Text>}
    </View>
  )
}

// Table components
export function Table({ children }: { children: React.ReactNode }) {
  return <ScrollView horizontal={true} style={styles.tableWrapper} contentContainerStyle={styles.tableContent}>{children}</ScrollView>
}

export function Th({ children, style }: { children?: React.ReactNode; style?: any }) {
  return <Text style={[styles.th, style]}>{children}</Text>
}

export function Td({ children, style, numeric = false }: { children?: React.ReactNode; style?: any; numeric?: boolean }) {
  return <Text style={[styles.td, numeric && styles.tdNumeric, style]}>{children}</Text>
}

export function MoneyCell({ children }: { children: React.ReactNode }) {
  return <Td numeric>{children}</Td>
}

// Modal - centered on all platforms
export function Modal({ open, title, onClose, children, footer }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  if (!open) return null

  return (
    <RNModal
      visible={open}
      onRequestClose={onClose}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.modalClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={24} color={Colors.ink500} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent}>
            {children}
          </ScrollView>
          {footer && (
            <View style={styles.modalFooter}>
              {footer}
            </View>
          )}
        </View>
      </View>
    </RNModal>
  )
}

// Card component
export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.card, style]}>{children}</View>
}

// Button variants
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

const BUTTON_STYLES: Record<ButtonVariant, { bg: string; text: string; border: string }> = {
  primary: { bg: Colors.brand600, text: Colors.surface, border: Colors.brand600 },
  secondary: { bg: Colors.surface, text: Colors.ink800, border: Colors.ink300 },
  ghost: { bg: 'transparent', text: Colors.ink600, border: 'transparent' },
  danger: { bg: Colors.danger, text: Colors.surface, border: Colors.danger },
}

export function Button({
  variant = 'secondary',
  loading = false,
  fullWidth = false,
  children,
  style,
  disabled,
  onPress,
  ...props
}: {
  variant?: ButtonVariant
  loading?: boolean
  fullWidth?: boolean
  children: React.ReactNode
  style?: any
  disabled?: boolean
  onPress?: () => void
} & any) {
  const buttonVariant = (variant ?? 'secondary') as ButtonVariant
  const colors = BUTTON_STYLES[buttonVariant]
  const isDisabled = disabled || loading

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: colors.bg, borderColor: colors.border },
        fullWidth && styles.buttonFullWidth,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={isDisabled ? 1 : 0.85}
      {...props}
    >
      {loading && <ActivityIndicator size="small" color={variant === 'primary' || variant === 'danger' ? Colors.surface : Colors.brand600} />}
      <Text style={[styles.buttonText, { color: colors.text }, isDisabled && styles.buttonTextDisabled]}>{children}</Text>
    </TouchableOpacity>
  )
}

// Input component
export function Input({ style, placeholder, value, onChangeText, secureTextEntry, keyboardType, disabled, ...props }: any) {
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={[styles.input, disabled && styles.inputDisabled, style]}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        disabled={disabled}
        {...props}
      />
      {props.error && <Text style={styles.inputError}>{props.error}</Text>}
      {props.hint && !props.error && <Text style={styles.inputHint}>{props.hint}</Text>}
    </View>
  )
}

// Label component
export function Label({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[styles.label, style]}>{children}</Text>
}

export { VEHICLE_STATUS_TONE, TRIP_STATUS_TONE, DRIVER_STATUS_TONE, WORK_ORDER_STATUS_TONE, SCHEDULE_STATUS_TONE, REMINDER_STATUS_TONE, USER_ROLE_TONE, USER_STATUS_TONE, ORG_STATUS_TONE, DOC_STATUS_TONE }
export { Colors, Spacing, BorderRadius, Typography }
export type { Tone } from './tokens'
export { TONE_COLORS } from './tokens'
export { MoneyInput, OptionSelect } from './form'

const styles = StyleSheet.create({
  // Badge
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  loadingText: {
    color: Colors.ink500,
    fontSize: 14,
  },

  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.ink100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.ink800,
    marginBottom: Spacing.xs,
  },
  emptyDescription: {
    fontSize: 14,
    color: Colors.ink500,
    textAlign: 'center',
  },

  // Error state
  errorContainer: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.danger,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 14,
  },
  errorRetry: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  errorRetryText: {
    color: Colors.danger,
    fontWeight: '600',
    fontSize: 14,
  },

  // Page header
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  pageHeaderContent: {
    flex: 1,
  },
  pageHeaderTitle: {
    ...Typography.h1,
    color: Colors.ink900,
    marginBottom: 4,
  },
  pageHeaderDescription: {
    ...Typography.body,
    color: Colors.ink500,
  },
  pageHeaderActions: {
    flexShrink: 0,
  },

  // Section title
  sectionTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitleText: {
    ...Typography.h3,
    color: Colors.ink900,
  },

  // Stat tile
  statTile: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statTileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statTileLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.ink500,
  },
  statTileIcon: {
    // View style - no color property (that's for Text)
  },
  statTileValue: {
    marginTop: 8,
    fontSize: 28,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  statTileSub: {
    marginTop: 4,
    fontSize: 11,
    color: Colors.ink500,
  },

  // Table
  tableWrapper: {
    marginHorizontal: -Spacing.md,
    marginBottom: Spacing.md,
  },
  tableContent: {
    paddingHorizontal: Spacing.md,
  },
  th: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: Colors.ink500,
  },
  td: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 13,
    color: Colors.ink800,
  },
  tdNumeric: {
    textAlign: 'right',
    fontFamily: 'monospace',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(34, 37, 43, 0.4)',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 500,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.ink900,
  },
  modalClose: {
    padding: 4,
  },
  modalBody: {
    maxHeight: '60%',
  },
  modalBodyContent: {
    padding: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.ink200,
    backgroundColor: Colors.ink50,
    borderBottomLeftRadius: BorderRadius.lg,
    borderBottomRightRadius: BorderRadius.lg,
  },

  // Card
  card: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },

  // Button
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
  },
  buttonFullWidth: {
    width: '100%',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  buttonTextDisabled: {
    opacity: 0.7,
  },

  // Input
  inputWrapper: {
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.label,
    color: Colors.ink700,
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.ink900,
    minHeight: 44,
  },
  inputDisabled: {
    backgroundColor: Colors.ink100,
    color: Colors.ink500,
  },
  inputError: {
    fontSize: 12,
    color: Colors.danger,
    marginTop: 4,
  },
  inputHint: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 4,
  },
})