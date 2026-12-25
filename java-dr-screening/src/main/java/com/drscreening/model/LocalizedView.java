package com.drscreening.model;

public record LocalizedView(
    String languageCode,
    String nativeName,
    String englishName,
    String sectionHeader,
    String outcomeBadge,
    String headline,
    String bodyMessage,
    String nextStepHeading,
    String nextStepAction,
    String safetyNotice,
    String listenLabel,
    String voiceScript,
    String qualityLabel,
    String qualityValue,
    String stabilityLabel,
    String stabilityValue,
    String consistencyLabel,
    String consistencyValue,
    String xaiCaption
) {}
