// An Android library module. gyo run, gyo build and gyo install include it in
// the app's Gradle build from wherever node_modules keeps this package.
plugins {
    id("com.android.library")
}

android {
    namespace = "gyo.plugins.audio"
    compileSdk = 36

    defaultConfig {
        minSdk = 24
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets {
        getByName("main") {
            java.directories.add("src/main/kotlin")
        }
    }
}

dependencies {
    // The app brings the bridge module; this one only needs BridgeHandler to compile.
    compileOnly(project(":gyo-bridge"))

    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.media3:media3-exoplayer:1.11.1")
    implementation("androidx.media3:media3-session:1.11.1")

    testImplementation("junit:junit:4.13.2")
}
