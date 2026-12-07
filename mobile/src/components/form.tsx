/**
 * Mobile form components following the Yatrik style guide.
 *
 * Adapted from web/src/components/form.tsx for React Native.
 */

import { useState } from 'react'
import { View, Text, TextInput, ScrollView, StyleSheet, TouchableOpacity, Keyboard, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { clsx } from 'clsx'
import { Colors, Spacing, BorderRadius, Typography } from './tokens'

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
      {loading && <Ionicons name="refresh" size={18} color={variant === 'primary' || variant === 'danger' ? Colors.surface : Colors.brand600} style={styles.buttonSpinner} />}
      <Text style={[styles.buttonText, { color: colors.text }, isDisabled && styles.buttonTextDisabled]}>{children}</Text>
    </TouchableOpacity>
  )
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label?: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <View style={styles.field}>
      {label && (
        <View style={styles.fieldLabel}>
          <Text style={[styles.label, required && styles.labelRequired]}>{label}</Text>
          {required && <Text style={styles.labelRequired}>*</Text>}
        </View>
      )}
      {children}
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  )
}

export function Input({
  style,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = 'default',
  disabled = false,
  label,
  error,
  hint,
  required,
  ...props
}: any) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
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
    </Field>
  )
}

export function Textarea({
  style,
  placeholder,
  value,
  onChangeText,
  disabled = false,
  label,
  error,
  hint,
  required,
  ...props
}: any) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <TextInput
        style={[styles.textarea, disabled && styles.inputDisabled, style]}
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        multiline={true}
        numberOfLines={4}
        disabled={disabled}
        {...props}
      />
    </Field>
  )
}

/**
 * A money input that speaks rupees to the user and paise to the backend.
 */
export function MoneyInput({
  value,
  onChange,
  label,
  error,
  hint,
  required,
  disabled = false,
  placeholder = '0.00',
}: {
  value: string
  onChange: (next: string) => void
  label?: string
  error?: string
  hint?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
}) {
  const finalPlaceholder = placeholder ?? '0.00'
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <View style={styles.moneyInputWrapper}>
        <Text style={styles.moneyPrefix}>₹</Text>
        <TextInput
          style={[styles.moneyInput, disabled && styles.inputDisabled]}
          placeholder={finalPlaceholder}
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          editable={!disabled}
        />
      </View>
    </Field>
  )
}

export function OptionSelect({
  value,
  onChange,
  options,
  label,
  error,
  hint,
  required,
  disabled = false,
  placeholder = 'Select...',
}: {
  value: string | undefined
  onChange: (next: string) => void
  options: readonly { value: string; label: string }[]
  label?: string
  error?: string
  hint?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
}) {
  const finalPlaceholder = placeholder ?? 'Select...'
  const [modalVisible, setModalVisible] = useState(false)
  const displayValue = value ? options.find(o => o.value === value)?.label ?? finalPlaceholder : finalPlaceholder

  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <TouchableOpacity
        style={[styles.select, disabled && styles.selectDisabled]}
        onPress={() => !disabled && setModalVisible(true)}
        disabled={disabled}
      >
        <Text style={[styles.selectText, { color: value ? Colors.ink900 : Colors.ink400 }]}>
          {displayValue}
        </Text>
        <Ionicons name="chevron-down" size={20} color={Colors.ink400} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
          activeOpacity={1}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{label ?? 'Select'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.ink500} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalList} contentContainerStyle={styles.modalListContent}>
              {options.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.modalOption,
                    value === option.value && styles.modalOptionSelected,
                  ]}
                  onPress={() => {
                    onChange(option.value)
                    setModalVisible(false)
                  }}
                >
                  <Text style={[
                    styles.modalOptionText,
                    value === option.value ? styles.modalOptionTextSelected : null,
                  ]}>
                    {option.label}
                  </Text>
                  {value === option.value && (
                    <Ionicons name="checkmark" size={20} color={Colors.brand600} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </Field>
  )
}

/**
 * A radio group rendered as buttons.
 */
export function ChoiceGroup<T extends string>({
  value,
  onChange,
  options,
  name,
}: {
  value: T
  onChange: (next: T) => void
  options: readonly { value: T; label: string }[]
  name: string
}) {
  return (
    <View style={styles.choiceGroup} role="radiogroup" aria-label={name}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <TouchableOpacity
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[
              styles.choiceButton,
              active ? styles.choiceButtonActive : styles.choiceButtonInactive,
            ]}
            activeOpacity={0.85}
          >
            <Text style={[
              styles.choiceButtonText,
              active ? styles.choiceButtonTextActive : styles.choiceButtonTextInactive,
            ]}>
              {o.label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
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
  buttonSpinner: {
    marginRight: -4,
  },

  // Field
  field: {
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    ...Typography.label,
    color: Colors.ink700,
  },
  labelRequired: {
    color: Colors.danger,
    marginLeft: 2,
  },
  fieldError: {
    fontSize: 12,
    color: Colors.danger,
    marginTop: 4,
  },
  fieldHint: {
    fontSize: 12,
    color: Colors.ink500,
    marginTop: 4,
  },

  // Input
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

  // Textarea
  textarea: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.ink900,
    minHeight: 80,
    paddingTop: 10,
    textAlignVertical: 'top',
  },

  // Money input
  moneyInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.md,
  },
  moneyPrefix: {
    paddingHorizontal: 12,
    fontSize: 14,
    color: Colors.ink500,
  },
  moneyInput: {
    flex: 1,
    paddingVertical: 10,
    paddingRight: 12,
    fontSize: 14,
    color: Colors.ink900,
    fontFamily: 'monospace',
  },

  // Select
  select: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
  },
  selectDisabled: {
    backgroundColor: Colors.ink100,
    borderColor: Colors.ink200,
  },
  selectText: {
    fontSize: 14,
  },

  // Choice group
  choiceGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceButton: {
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
  },
  choiceButtonActive: {
    borderColor: Colors.brand600,
    backgroundColor: Colors.brand50,
  },
  choiceButtonInactive: {
    borderColor: Colors.ink300,
    backgroundColor: Colors.surface,
  },
  choiceButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  choiceButtonTextActive: {
    color: Colors.brand700,
  },
  choiceButtonTextInactive: {
    color: Colors.ink700,
  },

  // Modal Select
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.ink950 + '80',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    maxHeight: '70%',
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.ink200,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.ink900,
  },
  modalList: {
    maxHeight: '60%',
  },
  modalListContent: {
    paddingVertical: Spacing.xs,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  modalOptionSelected: {
    backgroundColor: Colors.brand50,
  },
  modalOptionText: {
    fontSize: 16,
    color: Colors.ink900,
  },
  modalOptionTextSelected: {
    color: Colors.brand700,
    fontWeight: '600',
  },
})