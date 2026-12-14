import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppColors {
  AppColors._();

  // Brand Palette: Blue, Purple, White
  static const Color primaryBlue = Color(0xFF2563EB);
  static const Color primaryPurple = Color(0xFF6D28D9);
  static const Color accentBlueDark = Color(0xFF3B82F6);
  static const Color accentPurpleDark = Color(0xFF8B5CF6);

  // Light Surfaces
  static const Color lightCanvas = Color(0xFFF8FAFF);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceAlt = Color(0xFFEEF2FF);
  static const Color lightBorder = Color(0xFFE2E8F0);
  static const Color lightTextPrimary = Color(0xFF0F172A);
  static const Color lightTextSecondary = Color(0xFF475569);

  // Dark Surfaces
  static const Color darkCanvas = Color(0xFF090D1A);
  static const Color darkSurface = Color(0xFF11182B);
  static const Color darkSurfaceAlt = Color(0xFF17203A);
  static const Color darkBorder = Color(0xFF1E2947);
  static const Color darkTextPrimary = Color(0xFFF8FAFC);
  static const Color darkTextSecondary = Color(0xFF94A3B8);

  // Semantic States
  static const Color success = Color(0xFF059669);
  static const Color warning = Color(0xFFD97706);
  static const Color danger = Color(0xFFDC2626);
}

class AppTheme {
  AppTheme._();

  static TextTheme _buildTextTheme(TextTheme base, String languageCode, Color primaryText, Color secondaryText) {
    final TextTheme fontTheme = languageCode == 'bn'
        ? GoogleFonts.notoSansBengaliTextTheme(base)
        : GoogleFonts.plusJakartaSansTextTheme(base);

    return fontTheme.copyWith(
      headlineMedium: fontTheme.headlineMedium?.copyWith(
        fontWeight: FontWeight.w700,
        color: primaryText,
        letterSpacing: -0.4,
      ),
      titleLarge: fontTheme.titleLarge?.copyWith(
        fontWeight: FontWeight.w700,
        color: primaryText,
      ),
      titleMedium: fontTheme.titleMedium?.copyWith(
        fontWeight: FontWeight.w600,
        color: primaryText,
      ),
      bodyLarge: fontTheme.bodyLarge?.copyWith(
        color: primaryText,
        height: 1.5,
      ),
      bodyMedium: fontTheme.bodyMedium?.copyWith(
        color: secondaryText,
        height: 1.5,
      ),
      labelMedium: fontTheme.labelMedium?.copyWith(
        color: secondaryText,
        fontWeight: FontWeight.w600,
      ),
    );
  }

  static ThemeData light(String languageCode) {
    final base = ThemeData.light(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: AppColors.lightCanvas,
      colorScheme: const ColorScheme.light(
        primary: AppColors.primaryBlue,
        secondary: AppColors.primaryPurple,
        surface: AppColors.lightSurface,
        onPrimary: Colors.white,
        onSecondary: Colors.white,
        onSurface: AppColors.lightTextPrimary,
        outline: AppColors.lightBorder,
        error: AppColors.danger,
      ),
      textTheme: _buildTextTheme(
        base.textTheme,
        languageCode,
        AppColors.lightTextPrimary,
        AppColors.lightTextSecondary,
      ),
      cardTheme: CardThemeData(
        color: AppColors.lightSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.lightBorder, width: 1),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.lightSurface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.lightBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.lightBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.primaryBlue, width: 1.6),
        ),
      ),
    );
  }

  static ThemeData dark(String languageCode) {
    final base = ThemeData.dark(useMaterial3: true);
    return base.copyWith(
      scaffoldBackgroundColor: AppColors.darkCanvas,
      colorScheme: const ColorScheme.dark(
        primary: AppColors.accentBlueDark,
        secondary: AppColors.accentPurpleDark,
        surface: AppColors.darkSurface,
        onPrimary: Colors.white,
        onSecondary: Colors.white,
        onSurface: AppColors.darkTextPrimary,
        outline: AppColors.darkBorder,
        error: AppColors.danger,
      ),
      textTheme: _buildTextTheme(
        base.textTheme,
        languageCode,
        AppColors.darkTextPrimary,
        AppColors.darkTextSecondary,
      ),
      cardTheme: CardThemeData(
        color: AppColors.darkSurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(20),
          side: const BorderSide(color: AppColors.darkBorder, width: 1),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.darkSurfaceAlt,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.darkBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.darkBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: AppColors.accentBlueDark, width: 1.6),
        ),
      ),
    );
  }
}
