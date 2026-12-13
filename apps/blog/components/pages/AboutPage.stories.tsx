import type { Meta, StoryObj } from '@storybook/react';
import { InkLayout } from '@/components/essay/ink/InkLayout';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { LanguageProvider } from '@/lib/i18n';
import { AboutPage } from './AboutPage';

const meta = {
  title: 'Blog / About / Page',
  component: AboutPage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { args: { language = 'en' } }) => (
      <ThemeProvider>
        <LanguageProvider initialLanguage={language}>
          <InkLayout lang={language}>
            <Story />
          </InkLayout>
        </LanguageProvider>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof AboutPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const English: Story = { args: { language: 'en' } };
export const Chinese: Story = { args: { language: 'zh' } };
