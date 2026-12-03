import React from 'react';
import { useVoiceCall } from '../../hooks/useVoiceCall';
import CallScreen from '../../components/helpline/CallScreen';

export default function VoiceHelpline() {
  const call = useVoiceCall();
  return <CallScreen call={call} />;
}
