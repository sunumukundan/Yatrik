/**
 * Mobile login page - matches the web LoginPage.tsx functionality
 * Three auth methods: WhatsApp OTP, email OTP, email/password
 */

import React from 'react'
import { useState } from 'react'
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity } from 'react-native'
import { WebView } from 'react-native-webview'
import { useRouter, useSegments } from 'expo-router'
import { Ionicons, MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import { Button, Input, PageHeader, Card, LoadingState, ErrorState } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/components/ui'
import { StyleSheet } from 'react-native'
import type { TextStyle } from 'react-native'

// Turnstile site key from environment
const TURNSTILE_SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || ''

export default function LoginPage() {
  const { requestOtp, verifyOtp, login, signup, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const segments = useSegments()

  const [method, setMethod] = useState<'whatsapp' | 'email' | 'password'>('whatsapp')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [name, setName] = useState('')
  const [orgName, setOrgName] = useState('')
  const [isFirstTime, setIsFirstTime] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState('')

  // Handle OTP submission
  const handleOtpSubmit = async () => {
    if (otp.length !== 6) {
      setError('Please enter the 6-digit code')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await verifyOtp(identifier, otp, name || undefined, orgName || undefined)
      router.replace('/(tabs)/dashboard')
    } catch (err: any) {
      setError(err.message || 'Invalid code. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle sending OTP
  const handleSendOtp = async () => {
    if (!identifier.trim()) {
      setError('Please enter your phone number or email')
      return
    }
    // Check Turnstile for WhatsApp method
    if (method === 'whatsapp' && !turnstileToken) {
      setError('Please complete the security check.')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await requestOtp(identifier, undefined, turnstileToken)
      setOtpSent(true)
      setIsFirstTime(true) // Assume first time for mobile - the backend will tell us
    } catch (err: any) {
      setError(err.message || 'Failed to send code. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle password login
  const handlePasswordLogin = async () => {
    if (!identifier.trim() || !password) {
      setError('Please enter both email and password')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await login(identifier, password)
      router.replace('/(tabs)/dashboard')
    } catch (err: any) {
      setError(err.message || 'Invalid credentials')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle signup
  const handleSignup = async () => {
    if (!identifier.trim() || !password || !name.trim() || !orgName.trim()) {
      setError('Please fill all fields')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await signup(identifier, password, identifier.includes('@') ? '' : identifier, orgName)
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

  const tabs = ['WhatsApp', 'Email', 'Password']

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Logo */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <MaterialIcons name="local-shipping" size={32} color={Colors.surface} />
          </View>
          <Text style={styles.logoText}>Yatrik</Text>
          <Text style={styles.tagline}>Smarter Fleet. Smoother Journeys.</Text>
        </View>

        {/* Auth method tabs */}
        <View style={styles.tabsContainer}>
          {tabs.map((tab, index) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.tab,
                index === tabs.length - 1 && styles.tabLast,
                method === tab.toLowerCase() && styles.tabActive,
              ]}
              onPress={() => {
                setMethod(tab.toLowerCase() as 'whatsapp' | 'email' | 'password')
                setOtpSent(false)
                setError(null)
                setIdentifier('')
                setPassword('')
                setOtp('')
                setName('')
                setOrgName('')
                setIsFirstTime(false)
              }}
            >
              <Text style={[
                styles.tabText,
                method === tab.toLowerCase() && styles.tabTextActive,
              ]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form content */}
        <Card style={styles.formCard}>
          {error && <ErrorState message={error} />}

          {method === 'password' ? (
            // Email/Password login
            <>
              <Input
                label="Email"
                placeholder="you@example.com"
                value={identifier}
                onChangeText={setIdentifier}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <Input
                label="Password"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={true}
                autoComplete="password"
              />
              <Button
                variant="primary"
                fullWidth
                loading={isLoading}
                onPress={handlePasswordLogin}
              >
                Sign In
              </Button>
              <View style={styles.divider}>
                <Text style={styles.dividerText}>or</Text>
              </View>
              <Button
                variant="ghost"
                fullWidth
                onPress={() => router.push('/(auth)/signup')}
              >
                Create an account
              </Button>
            </>
          ) : (
            // Phone/Email OTP flow
            !otpSent ? (
              <>
                <Input
                  label={method === 'whatsapp' ? 'WhatsApp Number' : 'Email Address'}
                  placeholder={method === 'whatsapp' ? '+91 98765 43210' : 'you@example.com'}
                  value={identifier}
                  onChangeText={setIdentifier}
                  keyboardType={method === 'whatsapp' ? 'phone-pad' : 'email-address'}
                  autoCapitalize="none"
                  autoComplete={method === 'whatsapp' ? 'tel' : 'email'}
                />
                {method === 'whatsapp' && TURNSTILE_SITE_KEY && (
                  <View style={styles.turnstileContainer}>
                    <WebView
                      originWhitelist={['https://challenges.cloudflare.com']}
                      source={{
                        html: `
                          <html>
                            <head>
                              <meta name="viewport" content="width=device-width, initial-scale=1.0">
                              <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
                            </head>
                            <body style="margin: 0; padding: 0; background: transparent;">
                              <div class="cf-turnstile"
                                data-sitekey="${TURNSTILE_SITE_KEY}"
                                data-callback="onTurnstileSuccess"
                                data-theme="light"
                                data-size="normal">
                              </div>
                              <script>
                                window.onTurnstileSuccess = function(token) {
                                  window.ReactNativeWebView.postMessage(token);
                                };
                              </script>
                            </body>
                          </html>
                        `
                      }}
                      onMessage={(event: { nativeEvent: { data: string } }) => {
                        setTurnstileToken(event.nativeEvent.data)
                      }}
                      style={styles.turnstileWebView}
                      javaScriptEnabled={true}
                      domesticSchemes={['https']}
                      mixedContentMode="always"
                    />
                  </View>
                )}
                <Button
                  variant="primary"
                  fullWidth
                  loading={isLoading}
                  onPress={handleSendOtp}
                >
                  Send Code via WhatsApp
                </Button>
              </>
            ) : (
              // OTP verification
              <>
                <View style={styles.otpInfo}>
                  <Ionicons name="information-circle-outline" size={20} color={Colors.brand600} />
                  <Text style={styles.otpInfoText}>
                    We sent a 6-digit code via WhatsApp to <Text style={styles.otpInfoHighlight}>{identifier}</Text>
                  </Text>
                </View>
                <Input
                  label="Verification Code"
                  placeholder="123456"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  autoComplete="one-time-code"
                  style={styles.otpInput}
                />
                {isFirstTime && (
                  <>
                    <Input
                      label="Your Name"
                      placeholder="Rajesh Kumar"
                      value={name}
                      onChangeText={setName}
                      autoCapitalize="words"
                      autoComplete="name"
                    />
                    <Input
                      label="Organisation Name"
                      placeholder="Kumar Logistics"
                      value={orgName}
                      onChangeText={setOrgName}
                      autoCapitalize="words"
                    />
                  </>
                )}
                <Button
                  variant="primary"
                  fullWidth
                  loading={isLoading}
                  onPress={handleOtpSubmit}
                >
                  {isFirstTime ? 'Create Account & Sign In' : 'Verify & Sign In'}
                </Button>
                <Button
                  variant="ghost"
                  fullWidth
                  onPress={() => setOtpSent(false)}
                >
                  Resend Code
                </Button>
              </>
            )
          )}
        </Card>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing, you agree to our{' '}
            <TouchableOpacity style={styles.footerLinkWrapper}><Text style={styles.footerLink}>Terms of Service</Text></TouchableOpacity>{' '}
            and{' '}
            <TouchableOpacity style={styles.footerLinkWrapper}><Text style={styles.footerLink}>Privacy Policy</Text></TouchableOpacity>
          </Text>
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
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.ink100,
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  tabLast: {
    borderTopRightRadius: BorderRadius.sm,
    borderBottomRightRadius: BorderRadius.sm,
  },
  tabActive: {
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.ink500,
  },
  tabTextActive: {
    color: Colors.brand600,
  },
  formCard: {
    padding: Spacing.lg,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
  },
  dividerText: {
    flex: 1,
    textAlign: 'center',
    color: Colors.ink400,
    fontSize: 13,
  },
  otpInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.infoLight,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  otpInfoText: {
    fontSize: 13,
    color: Colors.ink700,
    flex: 1,
  },
  otpInfoHighlight: {
    fontWeight: '600',
    color: Colors.ink900,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 20,
    fontFamily: 'monospace',
  },
  footer: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  footerText: {
    fontSize: 12,
    color: Colors.ink500,
    textAlign: 'center',
    lineHeight: 20,
  },
  footerLink: {
    color: Colors.brand600,
    fontWeight: '500',
  },
  footerLinkWrapper: {
    // wrapper for link text
  },
  turnstileContainer: {
    marginVertical: Spacing.md,
    alignItems: 'center',
  },
  turnstileWebView: {
    width: '100%',
    height: 100,
    backgroundColor: 'transparent',
  },
})