import React, { useRef } from 'react';
import { View, StyleSheet, Pressable, Animated, Image, TouchableOpacity, Dimensions } from 'react-native';
import Text from '@components/Text';
import { COLORS, FONT_FAMILY } from '@constants/theme';
import { AntDesign, Feather } from '@expo/vector-icons';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const isSmallScreen = screenHeight < 900;

const NavigationHeader = ({
    title,
    onBackPress,
    color = COLORS.white,
    backgroundColor = COLORS.primaryThemeColor,
    logo = true,
    iconOneName,
    iconOnePress,
    iconTwoName,
    iconTwoPress,
    iconThreeName,
    iconThreePress,
    refreshIcon = false,
    refreshPress = () => { },
    checkIcon = false,
    checkPress = () => { }
}) => {

    const goBackScale = useRef(new Animated.Value(1)).current;

    // Use the restaurant logo2.png for the header (always)
    const logoSource = require('@assets/images/logo2.png');

    return (
        <View style={[styles.container, { backgroundColor }]}>
            <Pressable
                onPress={() => {
                    // small press animation then call back
                    try {
                        if (onBackPress) {
                            // animate then navigate
                            const a = goBackScale;
                            Animated.sequence([
                                Animated.timing(a, { toValue: 0.92, duration: 80, useNativeDriver: true }),
                                Animated.timing(a, { toValue: 1, duration: 120, useNativeDriver: true }),
                            ]).start(() => onBackPress());
                        }
                    } catch (e) {
                        if (onBackPress) onBackPress();
                    }
                }}
                onPressIn={() => Animated.timing(goBackScale, { toValue: 0.92, duration: 80, useNativeDriver: true }).start()}
                onPressOut={() => Animated.timing(goBackScale, { toValue: 1, duration: 120, useNativeDriver: true }).start()}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                style={styles.goBackContainer}
            >
                <Animated.View style={{ transform: [{ scale: goBackScale }] }}>
                    <AntDesign name="left" size={isSmallScreen ? 16 : 22} color={color} />
                </Animated.View>
            </Pressable>
            <Text style={[styles.title, { color }]}>{title}</Text>
            {logo && !isSmallScreen && <Image source={logoSource} style={styles.logoImage} />}
            {iconOneName &&
                <TouchableOpacity activeOpacity={0.8} onPress={iconOnePress}>
                    <AntDesign name={iconOneName} size={25} color={color} />
                </TouchableOpacity>
            }
            <View style={{ width: 15 }} />
            {iconTwoName &&
                <TouchableOpacity activeOpacity={0.8} onPress={iconTwoPress}>
                    <AntDesign name={iconTwoName} size={25} color={color} />
                </TouchableOpacity>
            }
            <View style={{ width: 5 }} />

            {iconThreeName &&
                <TouchableOpacity activeOpacity={0.8} onPress={iconThreePress}>
                    <AntDesign name={iconThreeName} size={25} color={color} />
                </TouchableOpacity>
            }
            {checkIcon &&
                <TouchableOpacity activeOpacity={0.8} onPress={checkPress}>
                    <Feather name="check-circle" size={30} color={COLORS.orange} />
                </TouchableOpacity>
            }
            {refreshIcon &&
                <TouchableOpacity activeOpacity={0.8} onPress={refreshPress}>
                    <Image source={require('@assets/images/header/refresh_button.png')} style={styles.refreshImage} />
                </TouchableOpacity>
            }
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: isSmallScreen ? 0 : 4,
        paddingBottom: isSmallScreen ? 2 : 8,
        paddingHorizontal: isSmallScreen ? 8 : 15,
        paddingRight: isSmallScreen ? 15 : 420,
        minHeight: isSmallScreen ? 28 : 44,
    },
    goBackContainer: {
        marginRight: isSmallScreen ? 6 : 15,
        padding: isSmallScreen ? 2 : 0,
    },
    title: {
        fontSize: isSmallScreen ? 12 : 18,
        fontFamily: FONT_FAMILY.urbanistBold,
        flex: 1,
        paddingLeft: isSmallScreen ? 2 : 10,
    },
    logoImage: {
        position: 'absolute',
        right: isSmallScreen ? 4 : 12,
        top: isSmallScreen ? -20 : -80,
        width: isSmallScreen ? 80 : 320,
        height: isSmallScreen ? 80 : 320,
        resizeMode: 'contain',
        zIndex: 999,
    },
    refreshImage: {
        width: isSmallScreen ? 20 : 30,
        height: isSmallScreen ? 20 : 30,
        resizeMode: 'contain',
        tintColor: COLORS.white,
    },
});

export default NavigationHeader;
