const formatName = (name) => {
  if (!name) return name;
  return name.trim().replace(/\s+/g, ' ');
};

const formatNumberStr = (str) => {
  if (!str) return str;
  return str.replace(/\D/g, '');
};

const formatPhoneNumber = (phone) => {
  if (!phone) return phone;

  let cleanPhone = phone.replace(/\D/g, ''); //+

  if (cleanPhone.startsWith('201')) {
    cleanPhone = cleanPhone.substring(1);
  }

  if (cleanPhone.startsWith('1')) {
    cleanPhone = '0' + cleanPhone;
  }

  return cleanPhone;
};

const formatEmail = (email) => {
  if (!email) return email;
  return email.trim().toLowerCase();
};

module.exports = {
  formatName,
  formatNumberStr,
  formatPhoneNumber,
  formatEmail
};