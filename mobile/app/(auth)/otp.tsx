/**
 * Mobile OTP verification page - matches web OTP flow
 * WhatsApp/email OTP verification with resend timer
 */

import { useState, useEffect, useRef } from 'react'
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, Alert, TouchableOpacity, TextInput } from 'react-native'
import { Link, useRouter, useLocalSearchParams } from 'expo-router'
import { MaterialIcons } from '@expo/vector-icons'
import { useAuth } from '@/context/AuthContext'
import { Button, Input, Card, LoadingState } from '@/components/ui'
import { Colors, Spacing, BorderRadius, Typography } from '@/components/ui'
import { StyleSheet } from 'react-native'
import type { TextStyle } from 'react-native'
import { WebView } from 'react-native-webview'

type OTPType = 'whatsapp' | 'email'
type OTPPurpose = 'login' | 'signup'

// Turnstile site key from environment
const TURNSTILE_SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY || ''

export default function OTPPage() {
  const { verifyOtp, resendOtp, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const params = useLocalSearchParams<{ type?: OTPType; purpose?: OTPPurpose; contact?: string }>()

  const otpType = params.type || 'whatsapp'
  const purpose = params.purpose || 'login'
  const contact = params.contact || ''

  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', ''])
  const [turnstileToken, setTurnstileToken] = useState('')
  const inputRefs = useRef<Array<TextInput | null>>([])

  // Start cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [resendCooldown])

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) value = value.slice(-1)
    const newDigits = [...otpDigits]
    newDigits[index] = value
    setOtpDigits(newDigits)
    setOtp(newDigits.join(''))

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus()
    } else if (!value && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }

    // Auto-submit when all 6 digits are filled
    if (newDigits.every(d => d.length === 1)) {
      handleVerify()
    }
  }

  const handleKeyPress = (index: number, value: string) => {
    // Handle backspace
    if (!value && index > 0) {
      const newDigits = [...otpDigits]
      newDigits[index] = ''
      newDigits[index - 1] = ''
      setOtpDigits(newDigits)
      setOtp(newDigits.join(''))
      inputRefs.current[index - 1]?.focus()
    }
  }

  const handlePaste = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, 6)
    const newDigits = digits.split('').map(d => d || '')
    while (newDigits.length < 6) newDigits.push('')
    setOtpDigits(newDigits)
    setOtp(digits)
    if (digits.length === 6) {
      handleVerify()
    }
  }

  const handleVerify = async () => {
    if (otp.length !== 6) {
      setError('Please enter the complete 6-digit code')
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      await verifyOtp(contact, otp)
      if (purpose === 'signup') {
        router.replace('/(tabs)/dashboard')
      } else {
        router.replace('/(tabs)/dashboard')
      }
    } catch (err: any) {
      setError(err.message || 'Invalid OTP. Please try again.')
      // Clear OTP on error
      setOtpDigits(['', '', '', '', '', ''])
      setOtp('')
      inputRefs.current[0]?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0) return
    setIsLoading(true)
    setError(null)
    try {
      // Include turnstile token for WhatsApp resend
      await resendOtp(contact, purpose, otpType === 'whatsapp' ? turnstileToken : undefined)
      setResendCooldown(60)
      setOtpDigits(['', '', '', '', '', ''])
      setOtp('')
      inputRefs.current[0]?.focus()
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP')
    } finally {
      setIsLoading(false)
    }
  }

  const formatContact = () => {
    if (otpType === 'whatsapp') {
      const cleaned = contact.replace(/\D/g, '')
      if (cleaned.length === 10) {
        return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`
      }
      if (cleaned.length === 12 && cleaned.startsWith('91')) {
        return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`
      }
    }
    return contact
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
          <Text style={styles.tagline}>Verify your {otpType === 'whatsapp' ? 'WhatsApp' : 'email'}</Text>
        </View>

        {/* Form */}
        <Card style={styles.formCard}>
          <Text style={styles.instructionText}>
            We sent a 6-digit code via WhatsApp to <Text style={styles.contactHighlight}>{formatContact()}</Text>
          </Text>

          {error && (
            <View style={styles.error}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* OTP Inputs */}
          <View style={styles.otpContainer}>
            {otpDigits.map((digit, index) => (
              <Input
                key={index}
                ref={(ref: TextInput | null) => { inputRefs.current[index] = ref }}
                value={digit}
                onChangeText={(value: string) => handleOtpChange(index, value)}
                onKeyPress={({ nativeEvent }: { nativeEvent: { key: string } }) => {
                  if (nativeEvent.key === 'Backspace') {
                    handleKeyPress(index, digit)
                  }
                }}
                style={styles.otpInput}
                textAlign="center"
                keyboardType="number-pad"
                maxLength={1}
                autoComplete="one-time-code"
                onPaste={handlePaste}
                editable={!isLoading}
              />
            ))}
          </View>

          {/* Resend Timer */}
          <View style={styles.resendContainer}>
            {resendCooldown > 0 ? (
              <Text style={styles.resendText}>
                Resend code in <Text style={styles.resendTimer}>{resendCooldown}s</Text>
              </Text>
            ) : (
              <>
                {otpType === 'whatsapp' && TURNSTILE_SITE_KEY && (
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
                <TouchableOpacity onPress={handleResend} disabled={isLoading} style={styles.resendButton}>
                  <Text style={styles.resendButtonText}>Resend Code</Text>
                </TouchableOpacity>
              </>
            )}
          </View>

          <Button
            variant="primary"
            fullWidth
            loading={isLoading}
            onPress={handleVerify}
            disabled={otp.length !== 6}
            style={styles.submitButton}
          >
            {purpose === 'signup' ? 'Create Account' : 'Sign In'}
          </Button>

          <View style={styles.changeContact}>
            <Text style={styles.changeContactText}>Wrong number/email? </Text>
            <Link href={`/(auth)/${purpose === 'signup' ? 'signup' : 'login'}`} style={styles.changeContactLink}>
              Change
            </Link>
          </View>
        </Card>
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
  instructionText: {
    fontSize: 15,
    color: Colors.ink700,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    lineHeight: 24,
  },
  contactHighlight: {
    fontWeight: '600' as TextStyle['fontWeight'],
    color: Colors.brand600,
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
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: Spacing.lg,
  },
  otpInput: {
    flex: 1,
    width: 48,
    height: 56,
    padding: 0,
    fontSize: 24,
    fontWeight: '600',
    borderWidth: 2,
    borderColor: Colors.ink300,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surface,
    color: Colors.ink900,
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  resendText: {
    fontSize: 14,
    color: Colors.ink500,
  },
  resendTimer: {
    fontWeight: '600' as TextStyle['fontWeight'],
    color: Colors.brand600,
  },
  resendButton: {
    paddingVertical: Spacing.xs,
  },
  resendButtonText: {
    fontSize: 14,
    color: Colors.brand600,
    fontWeight: '600' as TextStyle['fontWeight'],
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  changeContact: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.lg,
    gap: 4,
  },
  changeContactText: {
    fontSize: 14,
    color: Colors.ink500,
  },
  changeContactLink: {
    fontSize: 14,
    color: Colors.brand600,
    fontWeight: '600',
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