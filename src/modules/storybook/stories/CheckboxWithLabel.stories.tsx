import React from 'react';
import {StyleSheet, View} from 'react-native';
import {CheckboxWithLabel} from '@atb/components/checkbox';
import {
  ThemedStoryDecorator,
  ThemedStoryProps,
  themedStoryControls,
  themedStoryDefaultArgs,
} from '../ThemedStoryDecorator';
import {getColorByOption} from '../utils';
import {Meta} from '@storybook/react';
import {useArgs} from 'storybook/preview-api';

type CheckboxWithLabelProps = React.ComponentProps<typeof CheckboxWithLabel>;

type CheckboxWithLabelMetaProps = ThemedStoryProps<CheckboxWithLabelProps>;

const CheckboxWithLabelMeta: Meta<CheckboxWithLabelMetaProps> = {
  title: 'CheckboxWithLabel',
  component: CheckboxWithLabel,
  argTypes: {
    ...themedStoryControls,
  },
  args: {
    label: 'Label',
    checked: false,
    ...themedStoryDefaultArgs,
  },
  decorators: [ThemedStoryDecorator],
};

export default CheckboxWithLabelMeta;

const CheckboxWithLabelStory = (args: CheckboxWithLabelMetaProps) => {
  const [, updateArgs] = useArgs<CheckboxWithLabelMetaProps>();
  return (
    <View style={styles.container}>
      <CheckboxWithLabel
        {...args}
        color={getColorByOption(args.theme, args.storyColor)}
        onPress={(checked) => updateArgs({checked})}
      />
    </View>
  );
};

export const Default = {
  render: CheckboxWithLabelStory,
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'flex-start',
    padding: 12,
    flex: 1,
    rowGap: 12,
  },
});
