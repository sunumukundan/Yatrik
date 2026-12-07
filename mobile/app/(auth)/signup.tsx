/**
 * Mobile signup page - matches the web SignupPage.tsx functionality
 * Email/password signup with optional WhatsApp, org name, terms acceptance
 */

import React from 'react'
import { useState } from 'react'
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from 'react-native'
import { Link, useRouter } from 'expo-router'
import { MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import { Button, Input, Card, LoadingState } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/components/ui'
import { StyleSheet } from 'react-native'
import type { TextStyle } from 'react-native'

export default function SignupPage() {
  const { signup, isLoading: authLoading } = useAuth()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [orgName, setOrgName] = useState('')
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSignup = async () => {
    if (!email.trim() || !password || !orgName.trim()) {
      setError('Please fill all required fields')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    if (!termsAccepted) {
      setError('Please accept the Terms of Service and Privacy Policy')
      return
    }

    setIsLoading(true)
    setError(null)
    try {
      await signup(email, password, whatsapp, orgName)
      router.replace('/(tabs)/dashboard')
    } catch (err: any) {
      setError(err.message || 'Signup failed. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  if (authLoading) {
    return <LoadingState label="Restoring session…" />
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <MaterialIcons name="local-shipping" size={32} color={Colors.surface} />
          </View>
          <Text style={styles.logoText}>Yatrik</Text>
          <Text style={styles.tagline}>Create your fleet account</Text>
        </View>

        {/* Form */}
        <Card style={styles.formCard}>
          {error && (
            <View style={styles.error}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Input
            label="Email Address"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            required
          />

          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
            autoComplete="new-password"
            required
            hint="At least 8 characters"
          />

          <Input
            label="Confirm Password"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={true}
            autoComplete="new-password"
            required
          />

          <Input
            label="WhatsApp Number (optional)"
            placeholder="+91 98765 43210"
            value={whatsapp}
            onChangeText={setWhatsapp}
            keyboardType="phone-pad"
            autoComplete="tel"
          />

          <Input
            label="Organisation Name"
            placeholder="Kumar Logistics"
            value={orgName}
            onChangeText={setOrgName}
            autoCapitalize="words"
            required
          />

          {/* Terms acceptance */}
          <View style={styles.termsContainer}>
            <TouchableOpacity
              style={styles.termsCheckbox}
              onPress={() => setTermsAccepted(!termsAccepted)}
            >
              <View style={[
                styles.checkbox,
                termsAccepted && styles.checkboxChecked,
              ]}>
                {termsAccepted && (
                  <MaterialIcons name="check" size={18} color={Colors.surface} />
                )}
              </View>
              <Text style={styles.termsText}>
                I agree to the{' '}
                <TouchableOpacity style={styles.termsLinkWrapper}><Text style={styles.termsLink}>Terms of Service</Text></TouchableOpacity>{' '}
                and{' '}
                <TouchableOpacity style={styles.termsLinkWrapper}><Text style={styles.termsLink}>Privacy Policy</Text></TouchableOpacity>
              </Text>
            </TouchableOpacity>
          </View>

          <Button
            variant="primary"
            fullWidth
            loading={isLoading}
            onPress={handleSignup}
            style={styles.submitButton}
          >
            Create Account
          </Button>
        </Card>

        {/* Login link */}
        <View style={styles.loginLink}>
          <Text style={styles.loginLinkText}>Already have an account? </Text>
          <Link href="/(auth)/login" style={styles.loginLinkAction}>Sign In</Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xl,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.brand600,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  logoText: {
    ...Typography.h1,
    color: Colors.ink900,
    marginBottom: Spacing.xs,
  },
  tagline: {
    ...Typography.body,
    color: Colors.ink500,
    fontWeight: '400' as const,
  },
  formCard: {
    padding: Spacing.lg,
  },
  error: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: Colors.danger,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 14,
    textAlign: 'center',
  },
  termsContainer: {
    marginBottom: Spacing.md,
  },
  termsCheckbox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  checkboxChecked: {
    backgroundColor: Colors.brand600,
    borderColor: Colors.brand600,
  },
  termsText: {
    fontSize: 13,
    color: Colors.ink700,
    lineHeight: 20,
    flex: 1,
  },
  termsLink: {
    color: Colors.brand600,
    fontWeight: '500',
  },
  termsLinkWrapper: {
    // wrapper for link text
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  loginLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.lg,
    gap: 4,
  },
  loginLinkText: {
    fontSize: 14,
    color: Colors.ink500,
  },
  loginLinkAction: {
    fontSize: 14,
    color: Colors.brand600,
    fontWeight: '600',
  },
})