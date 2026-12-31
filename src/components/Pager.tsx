import React, { Children, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '@/theme';

export interface PagerProps {
  children: React.ReactNode;
  page: number;
  onPageChange: (page: number) => void;
  label: string;
  style?: StyleProp<ViewStyle>;
}

export default function Pager({ children, page, onPageChange, label, style }: PagerProps) {
  const scroll = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const count = Children.count(children);
  useEffect(() => {
    scroll.current?.scrollTo({ x: width * page, animated: false });
  }, [width, page]);

  const arrow = (direction: -1 | 1) => (
    <Pressable
      testID="pager-arrow"
      accessibilityRole="button"
      accessibilityLabel={`${direction < 0 ? '이전' : '다음'} ${label}`}
      style={[styles.arrow, direction < 0 ? styles.left : styles.right]}
      onPress={() => onPageChange(page + direction)}
    >
      <Text style={styles.icon}>{direction < 0 ? '‹' : '›'}</Text>
    </Pressable>
  );

  return (
    <View style={style ?? styles.fill} onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={e => {
          // Web does not fire onMomentumScrollEnd. Update only once the page has snapped.
          const x = e.nativeEvent.contentOffset.x;
          const next = Math.round(x / width);
          if (next >= 0 && next < count && Math.abs(x - next * width) < 1 && next !== page) {
            onPageChange(next);
          }
        }}
      >
        {width > 0 && Children.map(children, (child, i) => (
          <View style={{ width, height: '100%' }} aria-hidden={i !== page}>{child}</View>
        ))}
      </ScrollView>
      {Platform.OS === 'web' && page > 0 && arrow(-1)}
      {Platform.OS === 'web' && page + 1 < count && arrow(1)}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  arrow: {
    position: 'absolute', top: '50%', marginTop: -24, width: 44, height: 48,
    justifyContent: 'center', alignItems: 'center',
  },
  left: { left: 0 },
  right: { right: 0 },
  icon: { fontSize: 32, color: colors.textSecondary, lineHeight: 38 },
});
