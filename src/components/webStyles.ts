import { Platform } from 'react-native';

/** Remove the browser focus ring on text inputs (web preview only; no effect on iOS/Android). */
export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {};
