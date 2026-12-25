package com.drscreening;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main Spring Boot entry point for Dr.Screening (pure Java 21 web app & website).
 * Run with: mvn spring-boot:run
 */
@SpringBootApplication
public class DrScreeningApplication {

    public static void main(String[] args) {
        SpringApplication.run(DrScreeningApplication.class, args);
    }
}
