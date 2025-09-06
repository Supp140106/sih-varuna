import { Check, ChevronDown, ChevronLeft, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const MultiStepForm = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({
    locationAccess: null,
    language: 'English',
    name: '',
    age: '',
    gender: '',
  });
  const [showGenderDropdown, setShowGenderDropdown] = useState(false);

  const languages = ['English', 'हिन्दी', 'বাংলা'];
  const genders = ['Male', 'Female', 'Other', 'Prefer not to say'];

  const handleLocationAccess = (access:any) => {
    setFormData({ ...formData, locationAccess: access });
    setTimeout(() => setCurrentStep(1), 500);
  };

  const handleLanguageSelect = (language:string) => {
    setFormData({ ...formData, language });
  };

  const handleInputChange = (field:any, value:any) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleNext = () => {
    if (currentStep < 2) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };

  const handleSubmit = () => {
    Alert.alert('Form submitted successfully!', JSON.stringify(formData, null, 2));
    console.log('Form submitted:', formData);
  };

  const isFormValid = () => formData.name.trim() && formData.age.trim() && formData.gender;

  // Step 1: Location Access
  const LocationStep = () => (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconWrapper}>
          <MapPin size={40} color="white" />
        </View>
        <Text style={styles.title}>Allow Location Access</Text>
        <Text style={styles.subtitle}>
          To give you the best experience, we need to know your location.
        </Text>

        <TouchableOpacity style={styles.primaryButton} onPress={() => handleLocationAccess(true)}>
          <Text style={styles.primaryButtonText}>YES</Text>
        </TouchableOpacity>
        
      </View>
    </View>
  );

  // Step 2: Language Selection
  const LanguageStep = () => (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Select Language</Text>
        <View style={{ marginVertical: 20 }}>
          {languages.map((lang) => (
            <TouchableOpacity
              key={lang}
              onPress={() => handleLanguageSelect(lang)}
              style={[
                styles.languageItem,
                formData.language === lang && styles.languageItemSelected,
              ]}
            >
              <Text style={styles.languageText}>{lang}</Text>
              {formData.language === lang && (
                <View style={styles.checkWrapper}>
                  <Check size={16} color="white" />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.primaryButton} onPress={handleNext}>
          <Text style={styles.primaryButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Step 3: User Info
  const InfoStep = () => (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ChevronLeft size={24} color="gray" />
          </TouchableOpacity>
          <Text style={styles.titleCenter}>Info</Text>
        </View>

        <View style={{ marginVertical: 10 }}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            placeholder="Enter your name"
            onChangeText={(text) => handleInputChange('name', text)}
          />
        </View>

        <View style={{ marginVertical: 10 }}>
          <Text style={styles.label}>Age</Text>
          <TextInput
            style={styles.input}
            value={formData.age}
            placeholder="Enter your age"
            keyboardType="numeric"
            onChangeText={(text) => handleInputChange('age', text)}
          />
        </View>

        <View style={{ marginVertical: 10 }}>
          <Text style={styles.label}>Gender</Text>
          <TouchableOpacity
            style={styles.input}
            onPress={() => setShowGenderDropdown(!showGenderDropdown)}
          >
            <Text style={{ color: formData.gender ? 'black' : 'gray' }}>
              {formData.gender || 'Select your gender'}
            </Text>
            <ChevronDown
              size={20}
              color="gray"
              style={{ transform: [{ rotate: showGenderDropdown ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>
          {showGenderDropdown &&
            genders.map((gender) => (
              <TouchableOpacity
                key={gender}
                style={styles.dropdownItem}
                onPress={() => {
                  handleInputChange('gender', gender);
                  setShowGenderDropdown(false);
                }}
              >
                <Text>{gender}</Text>
              </TouchableOpacity>
            ))}
        </View>

        <TouchableOpacity
          style={[styles.primaryButton, !isFormValid() && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={!isFormValid()}
        >
          <Text style={styles.primaryButtonText}>Next</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const steps = [LocationStep, LanguageStep, InfoStep];
  const CurrentStepComponent = steps[currentStep];

  return <CurrentStepComponent />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#F3F4F6',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 30,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
  },
  titleCenter: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    flex: 1,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 14,
    borderRadius: 20,
    marginTop: 10,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryButtonText: {
    color: '#6B7280',
    fontSize: 16,
  },
  languageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 15,
    backgroundColor: '#F3F4F6',
    marginBottom: 10,
  },
  languageItemSelected: {
    backgroundColor: '#DBEAFE',
    borderWidth: 2,
    borderColor: '#3B82F6',
  },
  languageText: { fontSize: 16, fontWeight: '500' },
  checkWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#F3F4F6',
    padding: 14,
    borderRadius: 15,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dropdownItem: {
    padding: 14,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderColor: '#E5E7EB',
  },
  disabledButton: {
    backgroundColor: '#E5E7EB',
  },
});

export default MultiStepForm;
