// Conversations stub — the full chat reader will come next.
import React from 'react';
import { Text } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { Card } from '../components/Card';
import { typography } from '../theme/typography';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

export function ConversationsScreen() {
    return (
        <ScreenContainer>
            <Card tone="dark">
                <Text style={{ ...typography.h2, color: colors.onCard }}>Conversations</Text>
                <Text style={{ ...typography.body, color: colors.onCardSoft, marginTop: spacing.sm }}>
                    Live + historical chats across web, Messenger, IG, WhatsApp — landing here in
                    the next pass. Auth, navigation, and the API client are already wired so we
                    can plug it straight in.
                </Text>
            </Card>
        </ScreenContainer>
    );
}
