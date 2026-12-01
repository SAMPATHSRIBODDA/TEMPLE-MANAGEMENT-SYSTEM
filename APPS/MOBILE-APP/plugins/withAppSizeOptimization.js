const { withAppBuildGradle, withGradleProperties } = require('@expo/config-plugins');

const withAppSizeOptimization = (config) => {
  // 1. Optimize gradle.properties for R8 and Dexing
  config = withGradleProperties(config, (gradleConfig) => {
    const propertiesToSet = [
      { key: 'android.enableR8.fullMode', value: 'true' },
      { key: 'reactNativeArchitectures', value: 'armeabi-v7a,arm64-v8a' }, // Strip x86/x86_64 emulator bloat from production
    ];

    propertiesToSet.forEach(({ key, value }) => {
      const existing = gradleConfig.modResults.find((item) => item.type === 'property' && item.key === key);
      if (existing) {
        existing.value = value;
      } else {
        gradleConfig.modResults.push({ type: 'property', key, value });
      }
    });

    return gradleConfig;
  });

  // 2. Optimize app/build.gradle (ProGuard, R8, Resource Shrinking, Packaging exclusions)
  config = withAppBuildGradle(config, (gradleConfig) => {
    let contents = gradleConfig.modResults.contents;

    // Ensure shrinkResources and minifyEnabled are enabled in release
    if (!contents.includes('shrinkResources true')) {
      contents = contents.replace(
        /buildTypes\s*\{[\s\S]*?release\s*\{/,
        (match) => `${match}\n            minifyEnabled true\n            shrinkResources true\n            proguardFiles getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro"`
      );
    }

    // Exclude unused vector fonts from @expo/vector-icons to save ~4MB
    const packagingOptimization = `
    packagingOptions {
        // Exclude unused vector icon font files (we only use MaterialCommunityIcons)
        exclude "fonts/AntDesign.ttf"
        exclude "fonts/Entypo.ttf"
        exclude "fonts/EvilIcons.ttf"
        exclude "fonts/Feather.ttf"
        exclude "fonts/FontAwesome.ttf"
        exclude "fonts/FontAwesome5_Brands.ttf"
        exclude "fonts/FontAwesome5_Regular.ttf"
        exclude "fonts/FontAwesome5_Solid.ttf"
        exclude "fonts/FontAwesome6_Brands.ttf"
        exclude "fonts/FontAwesome6_Regular.ttf"
        exclude "fonts/FontAwesome6_Solid.ttf"
        exclude "fonts/Fontisto.ttf"
        exclude "fonts/Foundation.ttf"
        exclude "fonts/Ionicons.ttf"
        exclude "fonts/MaterialIcons.ttf"
        exclude "fonts/Octicons.ttf"
        exclude "fonts/SimpleLineIcons.ttf"
        exclude "fonts/Zocial.ttf"
        // Strip duplicate C++ native licenses and manifests
        exclude "META-INF/*.version"
    }
`;

    if (!contents.includes('fonts/AntDesign.ttf')) {
      contents = contents.replace(/android\s*\{/, (match) => `${match}\n${packagingOptimization}`);
    }

    gradleConfig.modResults.contents = contents;
    return gradleConfig;
  });

  return config;
};

module.exports = withAppSizeOptimization;
