import React from 'react';
import {
  RadioSectionItem,
  ButtonSectionItem,
  CounterSectionItem,
  EditActionSectionItem,
  ExpandableSectionItem,
  FavoriteDepartureSectionItem,
  FavoriteSectionItem,
  GenericClickableSectionItem,
  GenericSectionItem,
  HeaderSectionItem,
  LinkSectionItem,
  LocationInputSectionItem,
  MessageSectionItem,
  PhoneInputSectionItem,
  Section,
  SectionProps,
  TextInputSectionItem,
  CheckboxSectionItem,
  ToggleSectionItem,
  RadioGroupSection,
  ContainerSizingType,
  SelectionInlineSectionItem,
} from '@atb/components/sections';
import {Meta} from '@storybook/react';
import {ScrollView, View} from 'react-native';
import {
  themedStoryControls,
  ThemedStoryDecorator,
  themedStoryDefaultArgs,
  ThemedStoryProps,
} from '../ThemedStoryDecorator';
import {ThemeText} from '@atb/components/text';
import {Warning} from '@atb/assets/svg/mono-icons/status';
import {ThemeIcon} from '@atb/components/theme-icon';
import {Edit, Filter} from '@atb/assets/svg/mono-icons/actions';
import {Time} from '@atb/assets/svg/mono-icons/time';
import {Travellers} from '@atb/assets/svg/mono-icons/ticketing';

type SectionMetaProps = ThemedStoryProps<SectionProps>;
const containerSizingType: ContainerSizingType[] = ['block', 'spacious'];

const SectionMeta: Meta<SectionMetaProps> = {
  title: 'Section',
  component: Section,
  argTypes: {
    ...themedStoryControls,
    type: {
      control: 'select',
      options: containerSizingType,
    },
  },
  args: {
    ...themedStoryDefaultArgs,
    type: 'block',
  },
};
export default SectionMeta;

export const AllSectionItemsList: Meta<SectionMetaProps> = {
  args: {
    style: {margin: 12},
    storyColor: 'background neutral 1',
  },
  decorators: [
    (Story, {args}) => (
      <ScrollView>
        <Story
          args={{
            ...args,
            children: (
              <Section>
                <HeaderSectionItem
                  text="HeaderSectionItem"
                  mode="heading"
                  transparent={false}
                />
                <ButtonSectionItem
                  label="ButtonSectionItem"
                  onPress={() => {}}
                />
                <RadioSectionItem
                  text="RadioSectionItem"
                  onPress={() => {}}
                  selected={false}
                />
                <RadioSectionItem
                  text="RadioSectionItem selected"
                  onPress={() => {}}
                  selected={true}
                />
                <RadioSectionItem
                  text="RadioSectionItem transparent"
                  onPress={() => {}}
                  selected={false}
                  transparent
                />
                <RadioSectionItem
                  text="RadioSectionItem transparent selected"
                  onPress={() => {}}
                  selected={true}
                  transparent
                />
                <CounterSectionItem
                  text="CounterSectionItem"
                  count={2}
                  addCount={() => {}}
                  removeCount={() => {}}
                />
                <ExpandableSectionItem
                  text="ExpandableSectionItem"
                  onPress={() => {}}
                  expandContent={<ThemeText>Content</ThemeText>}
                />
                <FavoriteDepartureSectionItem
                  favorite={{
                    id: '1',
                    lineId: '3',
                    quayId: '4',
                    quayName: 'FavoriteDepartureSectionItem',
                  }}
                />
                <FavoriteSectionItem
                  favorite={{
                    id: '1',
                    location: {
                      id: '2',
                      name: 'FavoriteSectionItem',
                      layer: 'address',
                      coordinates: {longitude: 3, latitude: 4},
                      locality: '',
                      category: [],
                      resultType: 'favorite',
                      favoriteId: '5',
                    },
                  }}
                />
                <GenericClickableSectionItem>
                  <ThemeText>GenericClickableSectionItem</ThemeText>
                </GenericClickableSectionItem>
                <GenericSectionItem>
                  <ThemeText>GenericSectionItem</ThemeText>
                </GenericSectionItem>
                <LinkSectionItem
                  text="LinkSectionItem"
                  leftIcon={{svg: Warning, color: 'info'}}
                />
                <LocationInputSectionItem
                  label="LocationInputSectionItem"
                  onPress={() => {}}
                />
                <MessageSectionItem
                  messageType="valid"
                  message="MessageSectionItem"
                />
                <PhoneInputSectionItem
                  label="PhoneInputSectionItem"
                  prefix="47"
                  onChangePrefix={() => {}}
                />
                <TextInputSectionItem label="TextInputSectionItem" />
                <ToggleSectionItem
                  text="ToggleSectionItem"
                  onValueChange={() => {}}
                />
                <ToggleSectionItem
                  leftImage={<ThemeIcon svg={Warning} />}
                  text="ToggleSectionItem"
                  subtext="Subtext"
                  onValueChange={() => {}}
                />
                <CheckboxSectionItem
                  title="CheckboxSectionItem"
                  isChecked={false}
                  onPress={() => {}}
                />
                <CheckboxSectionItem
                  title="CheckboxSectionItem checked"
                  isChecked={true}
                  onPress={() => {}}
                />
                <CheckboxSectionItem
                  title="CheckboxSectionItem"
                  description="Description"
                  label="new"
                  isChecked={false}
                  onPress={() => {}}
                />
                <SelectionInlineSectionItem
                  label="SelectionInlineSectionItem"
                  value="Text"
                  icon={Warning}
                  accessibility={{
                    accessibilityLabel: 'SelectionInlineSectionItem',
                  }}
                  onPress={() => {}}
                  onPressLabel="Label"
                  onPressIcon={Edit}
                />
                <SelectionInlineSectionItem
                  label="SelectionInlineSectionItem"
                  accessibility={{
                    accessibilityLabel: 'SelectionInlineSectionItem',
                  }}
                  onPress={() => {}}
                  onPressIcon={Edit}
                />
                <EditActionSectionItem
                  leftIcon={Time}
                  text="EditActionSectionItem"
                  subText="Subtext"
                  onPress={() => {}}
                />
              </Section>
            ),
          }}
        />
      </ScrollView>
    ),
    ThemedStoryDecorator,
  ],
};

export const OneSectionItem: Meta<SectionMetaProps> = {
  args: {style: {margin: 12}, storyColor: 'background neutral 1'},
  decorators: [
    (Story, {args}) => (
      <View>
        <Story
          args={{
            ...args,
            children: (
              <View>
                <Section>
                  <GenericClickableSectionItem>
                    <ThemeText>GenericClickableSectionItem</ThemeText>
                  </GenericClickableSectionItem>
                </Section>
              </View>
            ),
          }}
        />
      </View>
    ),
    ThemedStoryDecorator,
  ],
};

export const EditActionSectionItemStory: Meta<SectionMetaProps> = {
  args: {style: {margin: 12}, storyColor: 'background neutral 1'},
  decorators: [
    (Story, {args}) => (
      <ScrollView>
        <Story
          args={{
            ...args,
            children: (
              <Section>
                <EditActionSectionItem
                  leftIcon={Time}
                  text="With everything"
                  subText="Subtext"
                  onPress={() => {}}
                />
                <EditActionSectionItem
                  text="Without left icon"
                  subText="Subtext"
                  onPress={() => {}}
                />
                <EditActionSectionItem
                  leftIcon={Travellers}
                  text="Without subtext"
                  onPress={() => {}}
                />
                <EditActionSectionItem
                  leftIcon={Travellers}
                  text="Custom right icon"
                  subText="Subtext"
                  rightIcon={Filter}
                  onPress={() => {}}
                />
                <EditActionSectionItem
                  leftIcon={Travellers}
                  text="Quite long text on this one"
                  subText="And a pretty long subtext"
                  rightIcon={Filter}
                  onPress={() => {}}
                />
              </Section>
            ),
          }}
        />
      </ScrollView>
    ),
    ThemedStoryDecorator,
  ],
};

type RadioGroupItem = {
  id: string;
  text: string;
  subtext?: string;
  editable?: boolean;
};

const radioGroupItems: RadioGroupItem[] = [
  {id: '1', text: 'Option 1'},
  {id: '2', text: 'Option 2', subtext: 'Subtext'},
  {id: '3', text: 'Option 3 with right action', editable: true},
];

export const RadioGroupSectionStory: Meta<SectionMetaProps> = {
  args: {style: {margin: 12}},
  decorators: [
    (Story, {args}) => (
      <ScrollView>
        <Story
          args={{
            ...args,
            children: (
              <RadioGroupSection
                items={radioGroupItems}
                selected={radioGroupItems[0]}
                keyExtractor={(item) => item.id}
                itemToText={(item) => item.text}
                itemToSubtext={(item) => item.subtext}
                itemToRightAction={(item) =>
                  item.editable
                    ? {
                        icon: Edit,
                        onPress: () => {},
                        accessibilityLabel: `Edit ${item.text}`,
                      }
                    : undefined
                }
              />
            ),
          }}
        />
      </ScrollView>
    ),
    ThemedStoryDecorator,
  ],
};
