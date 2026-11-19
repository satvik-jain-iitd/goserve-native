import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { MenuItem, CustomizerOption } from "@goserve/domain-models";
import { formatCurrencyINR } from "@goserve/shared-utils";
import { GoBottomSheet, GoButton, GoPriceDisplay, GoQuantityStepper, GoIcon } from "@goserve/ui-components";

export interface DishCustomizerModalProps {
  item: MenuItem | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart: (item: MenuItem, selectedOptions: CustomizerOption[], quantity: number) => void;
}

export const DishCustomizerModal: React.FC<DishCustomizerModalProps> = ({
  item,
  visible,
  onClose,
  onAddToCart,
}) => {
  if (!item) return null;

  const [quantity, setQuantity] = useState(1);
  const [selectedSingle, setSelectedSingle] = useState<Record<string, CustomizerOption>>(() => {
    const initial: Record<string, CustomizerOption> = {};
    item.customizerGroups?.forEach((group) => {
      if (group.type === "single" && group.options.length > 0) {
        initial[group.id] = group.options[0];
      }
    });
    return initial;
  });

  const [selectedMultiple, setSelectedMultiple] = useState<Record<string, CustomizerOption[]>>({});

  // Compute total dynamic price
  let totalDelta = 0;
  Object.values(selectedSingle).forEach((opt) => (totalDelta += opt.priceDelta || 0));
  Object.values(selectedMultiple).forEach((opts) => {
    opts.forEach((opt) => (totalDelta += opt.priceDelta || 0));
  });

  const unitPrice = item.price + totalDelta;
  const totalPrice = unitPrice * quantity;

  const toggleMultiOption = (groupId: string, option: CustomizerOption) => {
    setSelectedMultiple((prev) => {
      const currentList = prev[groupId] || [];
      const exists = currentList.some((o) => o.id === option.id);
      if (exists) {
        return {
          ...prev,
          [groupId]: currentList.filter((o) => o.id !== option.id),
        };
      } else {
        return {
          ...prev,
          [groupId]: [...currentList, option],
        };
      }
    });
  };

  const handleConfirm = () => {
    const allOptions: CustomizerOption[] = [
      ...Object.values(selectedSingle),
      ...Object.values(selectedMultiple).flat(),
    ];
    onAddToCart(item, allOptions, quantity);
    onClose();
  };

  return (
    <GoBottomSheet
      visible={visible}
      onClose={onClose}
      title="Customise your meal"
      subtitle={item.name}
      footer={
        <View style={styles.footerRow}>
          <GoQuantityStepper
            quantity={quantity}
            onIncrement={() => setQuantity((q) => q + 1)}
            onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
            min={1}
            size="md"
          />
          <GoButton
            title={`Add Item · ${formatCurrencyINR(totalPrice)}`}
            onPress={handleConfirm}
            size="md"
            style={styles.addBtn}
          />
        </View>
      }
    >
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollContent}>
        {/* Item Preview Card */}
        <View style={styles.itemHeader}>
          <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
          <View style={styles.itemHeaderText}>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.portionDetails ? (
              <Text style={styles.itemPortion}>{item.portionDetails}</Text>
            ) : null}
            <GoPriceDisplay price={item.price} size="md" />
          </View>
        </View>

        <View style={styles.divider} />

        {/* Customization Groups */}
        {item.customizerGroups?.map((group) => (
          <View key={group.id} style={styles.groupContainer}>
            <View style={styles.groupHeader}>
              <Text style={styles.groupTitle}>{group.title}</Text>
              {group.required ? (
                <Text style={styles.requiredTag}>REQUIRED</Text>
              ) : (
                <Text style={styles.optionalTag}>OPTIONAL</Text>
              )}
            </View>

            {group.type === "single" ? (
              // Single Select Radio Options
              <View style={styles.optionsList}>
                {group.options.map((opt) => {
                  const isSelected = selectedSingle[group.id]?.id === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      onPress={() => setSelectedSingle((prev) => ({ ...prev, [group.id]: opt }))}
                      style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                    >
                      <View style={styles.radioOuter}>
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                      <Text style={[styles.optionName, isSelected && styles.optionNameSelected]}>
                        {opt.name}
                      </Text>
                      {opt.priceDelta > 0 && (
                        <Text style={styles.deltaPrice}>+{formatCurrencyINR(opt.priceDelta)}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              // Multi Select Checkbox Options
              <View style={styles.optionsList}>
                {group.options.map((opt) => {
                  const currentList = selectedMultiple[group.id] || [];
                  const isSelected = currentList.some((o) => o.id === opt.id);
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      onPress={() => toggleMultiOption(group.id, opt)}
                      style={[styles.optionRow, isSelected && styles.optionRowSelected]}
                    >
                      <View style={[styles.checkboxOuter, isSelected && styles.checkboxSelected]}>
                        {isSelected && <GoIcon.Check size={12} color="#FFFFFF" strokeWidth={3} />}
                      </View>
                      <Text style={[styles.optionName, isSelected && styles.optionNameSelected]}>
                        {opt.name}
                      </Text>
                      {opt.priceDelta > 0 && (
                        <Text style={styles.deltaPrice}>+{formatCurrencyINR(opt.priceDelta)}</Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </GoBottomSheet>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    maxHeight: 420,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: Radius.sm, // Square with small 6px radius
    backgroundColor: Palette.border,
  },
  itemHeaderText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  itemName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 15,
    fontWeight: "700",
  },
  itemPortion: {
    ...Typography.caption,
    color: Palette.muted,
    marginVertical: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: Spacing.sm,
  },
  groupContainer: {
    marginBottom: Spacing.md,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  groupTitle: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 14,
    fontWeight: "800",
  },
  requiredTag: {
    ...Typography.caption,
    color: Palette.deepGreen,
    fontSize: 10,
    fontWeight: "800",
  },
  optionalTag: {
    ...Typography.caption,
    color: Palette.muted,
    fontSize: 10,
    fontWeight: "600",
  },
  optionsList: {
    gap: 6,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square with small 6px radius
    borderWidth: 1,
    borderColor: "transparent",
  },
  optionRowSelected: {
    borderColor: Palette.deepGreen,
    backgroundColor: "rgba(69, 101, 78, 0.06)",
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: Radius.xs, // Square with small 4px radius
    borderWidth: 2,
    borderColor: Palette.deepGreen,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: Palette.deepGreen,
  },
  checkboxOuter: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: Palette.muted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  checkboxSelected: {
    borderColor: Palette.deepGreen,
    backgroundColor: Palette.deepGreen,
  },
  checkMark: {
    color: Palette.white,
    fontSize: 11,
    fontWeight: "900",
  },
  optionName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    flex: 1,
  },
  optionNameSelected: {
    fontWeight: "700",
  },
  deltaPrice: {
    ...Typography.price,
    color: Palette.deepGreen,
    fontSize: 13,
    fontWeight: "700",
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addBtn: {
    flex: 1,
    marginLeft: Spacing.md,
  },
});
