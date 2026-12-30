import { useCallback, useEffect, useMemo, useState } from 'react'
import { onOnboardingReopened } from '../../components/onboarding/show-onboarding-event'
import { shouldShowOnboarding } from '../../components/onboarding/should-show-onboarding'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { OnboardingState } from '../../../../shared/onboarding/onboarding-state-types'
import { appStoreActions } from '@/store/actions'
import { selectOnboardingSettled } from '@/store/onboarding/onboarding-settled-gate'

export type OnboardingGate = ReturnType<typeof useOnboardingAndFeatureTips>

/** Custom build: only first-run onboarding stays; feature-tip and intro promos never auto-open. */
export function useOnboardingAndFeatureTips() {
  const [onboarding, setOnboarding] = useState<OnboardingState | null>(null)
  const [onboardingLoaded, setOnboardingLoaded] = useState(false)
  const [chatUiHereCornerCardOpen, setChatUiHereCornerCardOpen] = useState(false)

  const onboardingSettled = useAppStoreFields(
    ['persistedUIReady', 'onboardingSettled'],
    selectOnboardingSettled
  )
  const actions = appStoreActions

  const applyStartupOnboardingState = useCallback((state: OnboardingState): void => {
    setOnboarding(state)
    setOnboardingLoaded(true)
  }, [])

  useEffect(() => {
    return onOnboardingReopened(setOnboarding)
  }, [])

  useEffect(() => {
    // Suppress tours during unknown onboarding so first-run users cannot consume them before onboarding.
    const suppressTours = !onboardingLoaded || shouldShowOnboarding(onboarding)
    actions.setContextualToursOnboardingVisible(suppressTours)
  }, [actions, onboarding, onboardingLoaded])

  useEffect(() => {
    if (!onboardingSettled || !onboardingLoaded) {
      return
    }
    actions.setContextualToursAutoEligible(false)
  }, [actions, onboardingLoaded, onboardingSettled])

  const shouldRender = onboarding !== null && shouldShowOnboarding(onboarding)
  return useMemo(
    () => ({
      applyStartupOnboardingState,
      onboarding,
      setOnboarding,
      shouldRender,
      chatUiHereCornerCardOpen,
      setChatUiHereCornerCardOpen
    }),
    [applyStartupOnboardingState, onboarding, shouldRender, chatUiHereCornerCardOpen]
  )
}
