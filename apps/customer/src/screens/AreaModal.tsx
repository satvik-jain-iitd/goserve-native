import React, { useState } from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import { Palette, Radius, Spacing, Typography } from "@goserve/design-system";
import { GoIcon } from "@goserve/ui-components";
import { DeliveryAddress } from "@goserve/domain-models";
import { useCart } from "../state/CartContext";

export interface AreaModalProps {
  visible: boolean;
  onClose: () => void;
}

interface ServiceArea {
  pincode: string;
  name: string;
  eta: string;
  isServiced: boolean;
  landmark: string;
}

const SERVICE_AREAS: ServiceArea[] = [
  {
    pincode: "800001",
    name: "Boring Road & Fraser Road, Patna",
    eta: "14 MINS",
    isServiced: true,
    landmark: "Central Patna Kitchen #1 (Near AN College)",
  },
  {
    pincode: "800020",
    name: "Kankarbagh & Rajendra Nagar, Patna",
    eta: "15 MINS",
    isServiced: true,
    landmark: "Patna South Hub (Near Tempo Stand)",
  },
  {
    pincode: "800013",
    name: "Digha & Kurji, Patna",
    eta: "16 MINS",
    isServiced: true,
    landmark: "Digha Satellite Hub (Near St. Michael's)",
  },
  {
    pincode: "800003",
    name: "Patna City & Ashok Rajpath",
    eta: "18 MINS",
    isServiced: true,
    landmark: "East Patna Hub",
  },
  {
    pincode: "110092",
    name: "Laxmi Nagar, Delhi",
    eta: "Coming Soon",
    isServiced: false,
    landmark: "Outside Patna Launch Radius",
  },
  {
    pincode: "122002",
    name: "Cyber City, Gurgaon",
    eta: "Coming Soon",
    isServiced: false,
    landmark: "Outside Patna Launch Radius",
  },
];

export const AreaModal: React.FC<AreaModalProps> = ({ visible, onClose }) => {
  const { address, setAddress } = useCart();
  const [search, setSearch] = useState("");
  const [selectedArea, setSelectedArea] = useState<ServiceArea | null>(null);

  const filteredAreas = SERVICE_AREAS.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.pincode.includes(search)
  );

  const handleSelectArea = (area: ServiceArea) => {
    if (!area.isServiced) {
      setSelectedArea(area);
      return;
    }

    const updatedAddress: DeliveryAddress = {
      ...address,
      pincode: area.pincode,
      streetName: `${area.name}, ${area.pincode}`,
      landmark: area.landmark,
    };
    setAddress(updatedAddress);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Choose Delivery Location</Text>
              <Text style={styles.subtitle}>
                We deliver fresh within 2.5km of our dark kitchens
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <GoIcon.Close size={18} color={Palette.ink} />
            </TouchableOpacity>
          </View>

          {/* Search Box */}
          <View style={styles.searchBox}>
            <GoIcon.Pin size={16} color={Palette.forestGreen} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search area or 6-digit pincode (e.g. 110092)"
              placeholderTextColor={Palette.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          {/* Unserviceable Warning Notice (if user tapped an out of area location) */}
          {selectedArea && !selectedArea.isServiced && (
            <View style={styles.unserviceableCard}>
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                <GoIcon.Pin size={16} color={Palette.error} style={{ marginRight: 6 }} />
                <Text style={styles.unserviceableTitle}>
                  Outside 2.5km Delivery Radius
                </Text>
              </View>
              <Text style={styles.unserviceableBody}>
                {selectedArea.name} ({selectedArea.pincode}) is not currently within our 15-minute delivery radius. We strictly deliver within 2.5km to guarantee piping-hot food.
              </Text>
              <TouchableOpacity
                style={styles.notifyBtn}
                onPress={() => {
                  Alert.alert(
                    "Notification Set!",
                    `We will alert you on WhatsApp when GoServe opens a dark kitchen near ${selectedArea.name}!`
                  );
                  setSelectedArea(null);
                }}
              >
                <Text style={styles.notifyBtnText}>Notify Me When Available</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Service Area List */}
          <ScrollView style={styles.areaList} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionHeader}>SUPPORTED EAST DELHI HUBS</Text>
            {filteredAreas.map((area) => {
              const isSelected = address.pincode === area.pincode;
              return (
                <TouchableOpacity
                  key={area.pincode}
                  activeOpacity={0.8}
                  style={[
                    styles.areaRow,
                    isSelected && styles.areaRowSelected,
                    !area.isServiced && styles.areaRowUnserviced,
                  ]}
                  onPress={() => handleSelectArea(area)}
                >
                  <View style={styles.areaLeft}>
                    <View
                      style={[
                        styles.pinBadge,
                        area.isServiced ? styles.pinBadgeActive : styles.pinBadgeInactive,
                      ]}
                    >
                      {area.isServiced ? (
                        <GoIcon.Lightning size={14} color={Palette.forestGreen} />
                      ) : (
                        <GoIcon.History size={14} color={Palette.textMuted} />
                      )}
                    </View>
                    <View style={styles.areaInfo}>
                      <View style={styles.areaNameRow}>
                        <Text style={styles.areaName}>{area.name}</Text>
                        <Text style={styles.pincodeText}>({area.pincode})</Text>
                      </View>
                      <Text style={styles.landmarkText}>{area.landmark}</Text>
                    </View>
                  </View>

                  <View style={styles.areaRight}>
                    <View
                      style={[
                        styles.etaBadge,
                        area.isServiced ? styles.etaBadgeActive : styles.etaBadgeInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.etaText,
                          area.isServiced ? styles.etaTextActive : styles.etaTextInactive,
                        ]}
                      >
                        {area.eta}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: Palette.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
    paddingBottom: 34,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md + 4,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.08)",
  },
  title: {
    ...Typography.title,
    color: Palette.ink,
    fontSize: 18,
    fontWeight: "800",
  },
  subtitle: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Palette.parchment,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    fontSize: 16,
    color: Palette.ink,
    fontWeight: "700",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Palette.parchment,
    borderRadius: Radius.sm, // Square 6px
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.1)",
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    ...Typography.bodyMedium,
    flex: 1,
    color: Palette.ink,
    fontSize: 13,
  },
  unserviceableCard: {
    backgroundColor: "#FEF2F2",
    borderRadius: Radius.sm, // Square 6px
    borderWidth: 1,
    borderColor: "#F87171",
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
  },
  unserviceableTitle: {
    ...Typography.headline,
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "800",
  },
  unserviceableBody: {
    ...Typography.caption,
    color: "#7F1D1D",
    fontSize: 11,
    marginTop: 4,
    lineHeight: 16,
  },
  notifyBtn: {
    backgroundColor: Palette.ink,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    alignItems: "center",
    marginTop: 10,
  },
  notifyBtnText: {
    ...Typography.caption,
    color: Palette.white,
    fontWeight: "800",
    fontSize: 12,
  },
  sectionHeader: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: 6,
  },
  areaList: {
    paddingBottom: Spacing.lg,
  },
  areaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.05)",
  },
  areaRowSelected: {
    backgroundColor: "#F0F5ED",
  },
  areaRowUnserviced: {
    opacity: 0.65,
  },
  areaLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  pinBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  pinBadgeActive: {
    backgroundColor: "#DCFCE7",
  },
  pinBadgeInactive: {
    backgroundColor: "#F3F4F6",
  },
  pinBadgeText: {
    fontSize: 14,
  },
  areaInfo: {
    flex: 1,
  },
  areaNameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  areaName: {
    ...Typography.bodyMedium,
    color: Palette.ink,
    fontSize: 13,
    fontWeight: "800",
  },
  pincodeText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 12,
    marginLeft: 6,
  },
  landmarkText: {
    ...Typography.caption,
    color: Palette.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  areaRight: {
    marginLeft: 8,
  },
  etaBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.xs, // Owner mandate: square 4px
  },
  etaBadgeActive: {
    backgroundColor: Palette.deepGreen,
  },
  etaBadgeInactive: {
    backgroundColor: Palette.parchment,
    borderWidth: 1,
    borderColor: "rgba(38, 53, 40, 0.15)",
  },
  etaText: {
    ...Typography.caption,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  etaTextActive: {
    color: Palette.white,
  },
  etaTextInactive: {
    color: Palette.textMuted,
  },
});
